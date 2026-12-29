// Atualizar com um clique. A extensao grava os arquivos novos na propria pasta e recarrega. O Chrome so deixa com a pessoa mostrando a pasta uma vez.
// Aqui dentro mora a carteira, entao nada entra sem prova: a lista de arquivos vem assinada pela chave de identidade da extensao (a metade publica esta no manifesto) e cada arquivo e conferido antes e depois de gravar.
const NOME = /^[a-z0-9-]+\.(js|html|json|png|woff2)$/; const hex = async (b) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map((x) => x.toString(16).padStart(2, '0')).join(''); const bin = (t) => Uint8Array.from(atob(t), (c) => c.charCodeAt(0));
export const maisNova = (a, b) => { const [x, y] = [a, b].map((v) => String(v).split('.').map(Number)); for (let i = 0; i < 3; i += 1) if (x[i] !== y[i]) return x[i] > y[i]; return false; };

// ---- A pasta, lembrada entre uma vez e outra
const banco = () => new Promise((ok, no) => { const q = indexedDB.open('pasta', 1); q.onupgradeneeded = () => q.result.createObjectStore('p'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const usa = async (modo, f) => { const b = await banco(); try { return await new Promise((ok, no) => { const t = b.transaction('p', modo); const q = f(t.objectStore('p')); t.oncomplete = () => ok(q?.result); t.onerror = () => no(t.error); }); } finally { b.close(); } };
const lembra = () => usa('readonly', (s) => s.get('h')).catch(() => null); const guarda = (h) => usa('readwrite', (s) => s.put(h, 'h')).catch(() => {}); const esquece = () => usa('readwrite', (s) => s.delete('h')).catch(() => {});
export const jaSei = async () => !!(await lembra());
const poe = async (h, n, dado) => { const w = await (await h.getFileHandle(n, { create: true })).createWritable(); await w.write(dado); await w.close(); };
// So ha um jeito de saber se e a pasta de onde o Chrome le: escrever um papel nela e ver se a extensao enxerga.
async function eEsta(h) { try { await h.getFileHandle('manifest.json'); } catch { return false; } const n = `prova-${crypto.randomUUID()}.txt`; const k = crypto.randomUUID(); try { await poe(h, n, k); return (await fetch(chrome.runtime.getURL(n), { cache: 'no-store' }).then((r) => r.text()).catch(() => '')) === k; } finally { await h.removeEntry(n).catch(() => {}); } }
async function pasta() {
  let h = await lembra(); if (h && (await h.requestPermission({ mode: 'readwrite' })) !== 'granted') throw new Error('O Chrome não liberou a pasta');
  if (h && !(await eEsta(h).catch(() => false))) { await esquece(); throw new Error('A extensão mudou de pasta. Aperte de novo e escolha a de agora'); } if (h) return h;
  try { h = await showDirectoryPicker({ id: 'ordem', mode: 'readwrite', startIn: 'downloads' }); } catch (e) { throw new Error(e.name === 'AbortError' ? 'Nenhuma pasta escolhida' : e.message); }
  // Escolheu a de fora: procura dentro.
  let certa = (await eEsta(h)) ? h : null; let n = 0; if (!certa) for await (const x of h.values()) { if (x.kind !== 'directory' || (n += 1) > 60) continue; if (await eEsta(x).catch(() => false)) { certa = x; break; } }
  if (!certa) throw new Error('Não é esta. Escolha a pasta de onde o Chrome carrega a extensão'); await guarda(certa); return certa;
}

// ---- O pacote
async function pacote(acesso, versao) {
  const p = await fetch(`${acesso.base}/c/${acesso.codigo}/pacote.json`, { cache: 'no-store', credentials: 'omit', signal: AbortSignal.timeout(60000) }).then((r) => (r.ok ? r.json() : null)).catch(() => null); if (!p?.lista || !p.arquivos) throw new Error('Não consegui baixar a versão nova agora');
  const chave = await crypto.subtle.importKey('spki', bin(chrome.runtime.getManifest().key), { name: 'RSASSA-PKCS1-v1_5', hash: 'SHA-256' }, false, ['verify']); if (!(await crypto.subtle.verify('RSASSA-PKCS1-v1_5', chave, bin(p.assinatura || ''), new TextEncoder().encode(p.lista)))) throw new Error('O pacote não tem a assinatura certa. Nada foi trocado');
  const lista = JSON.parse(p.lista); if (!maisNova(lista.versao, versao)) throw new Error('Você já está na última versão'); const A = [];
  for (const [n, h] of Object.entries(lista.arquivos)) { if (!NOME.test(n) || n === 'acesso.json') throw new Error('Arquivo estranho no pacote. Nada foi trocado'); const b = bin(p.arquivos[n] || ''); if ((await hex(b)) !== h) throw new Error('Um arquivo veio diferente do assinado. Nada foi trocado'); A.push([n, b, h]); }
  if (!lista.arquivos['manifest.json'] || !lista.arquivos['fundo.js']) throw new Error('Pacote incompleto. Nada foi trocado'); return { versao: lista.versao, arquivos: A.sort(([a], [b]) => Number(a === 'manifest.json') - Number(b === 'manifest.json')) };
}

// Escreve tudo ao lado primeiro e so entao troca, o manifesto por ultimo. Depois le de volta e confere.
export async function atualiza(acesso, versao, diz = () => {}) {
  const h = await pasta(); diz('Baixando…'); const p = await pacote(acesso, versao); diz('Gravando…'); const W = [];
  try { for (const [n, b] of p.arquivos) { const w = await (await h.getFileHandle(n, { create: true })).createWritable(); W.push(w); await w.write(b); } } catch (e) { for (const w of W) await w.abort().catch(() => {}); throw new Error(`Não consegui gravar na pasta: ${e.message}`); }
  for (const w of W) await w.close(); for (const [n, , hh] of p.arquivos) if ((await hex(await (await (await h.getFileHandle(n)).getFile()).arrayBuffer())) !== hh) throw new Error('A gravação não ficou igual. Aperte de novo'); return p.versao;
}
