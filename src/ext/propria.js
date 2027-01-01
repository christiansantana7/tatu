// A conexao de cada pessoa (30/12/2026). A moeda, a carteira, os donos e o dia sao lidos daqui direto da rede, pela internet de quem usa, com o mesmo codigo do servidor (src/core). O servidor fica com as ordens e com o que e igual para todos.
// Por que: o link da Helius aceita 5 leituras por segundo POR PESSOA. Lendo tudo pelo servidor, todo mundo dividia as mesmas 5, e em 30/12 uma pessoa sozinha teve 584 leituras negadas.
// O endereco da rede vem do servidor na hora do uso. Nunca fica no pacote nem no GitHub. Qualquer tropeco, a leitura volta para o servidor sozinha.
import { criaBolso } from '../core/bolso.js'; import { bytes, u64de } from '../core/bytes.js'; import { criaDia } from '../core/dia.js'; import { criaContas } from '../core/filas.js'; import { criaGrandes } from '../core/grandes.js'; import { b64, para58 } from '../core/tx.js'; import { criaVivo, quantoTem } from '../core/vivo.js';
const PUMP = '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P'; const POOLS = 'pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA'; const SOL = 'So11111111111111111111111111111111111111112'; const PROGS = ['TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb', 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'];
export const DAQUI = 1e15; // versao de um fio que nasceu aqui. As do servidor sao bem menores: assim uma nunca passa pela outra
const dorme = (ms) => new Promise((z) => setTimeout(z, ms)); const falha = (t = 'The network did not answer. Try again') => Object.assign(new Error(t), { rede: true });
// Duas filas para as 5 por segundo. A alta e preco, saldo e moeda. A baixa e dono, dia e explicacao de venda: so anda se sobrarem 2 fichas para a alta.
export function criaRitmo({ porS = 4.6, cheio = 5, reserva = 2, agora = () => Date.now() } = {}) {
  let n = cheio; let em = agora(); const alta = []; const baixa = []; let h = null;
  const anda = () => { h = null; const a = agora(); n = Math.min(cheio, n + ((a - em) / 1000) * porS); em = a; for (const f of [alta, baixa]) while (f.length && f[0].ate < a) f.shift().nao(falha('Busy')); while (alta.length && n >= 1) { n -= 1; alta.shift().ok(); } while (!alta.length && baixa.length && n >= 1 + reserva) { n -= 1; baixa.shift().ok(); } if (alta.length || baixa.length) h = setTimeout(anda, 40); };
  return { vez: (pressa, ms) => new Promise((ok, nao) => { (pressa ? alta : baixa).push({ ok, nao, ate: agora() + ms }); if (!h) anda(); }), freia(ms) { n = Math.min(n, 0) - (ms / 1000) * porS; em = agora(); }, espera: () => alta.length + baixa.length, muda(v) { porS = v; } };
}
// Conta da curva de antes de a pump guardar o par. Mesma regra de rotas.contas no servidor.
const VELHA = [0x17, 0xb7, 0xf8, 0x37, 0x60, 0xd8, 0xac, 0x60]; const semVelha = (a) => { if (a?.owner !== PUMP) return a; const b = bytes(a.data[0]); if (b.length >= 115 || !VELHA.every((x, i) => b[i] === x)) return a; if (b[48] === 1) return null; const c = new Uint8Array(151); c.set(b); return { ...a, data: [b64(c), 'base64'] }; };
export function arruma(r, enderecos, fluxo) { const L = r.contas.map(semVelha); if (enderecos.length >= 8 && L[0]?.owner === PUMP && !L[4]) { const b = bytes(L[0].data[0]); if (b[48] === 1 && u64de(b, 32) === 0n) L[0] = null; } return { slot: r.slot, contas: L.map((a) => a && { dono: a.owner, lamports: a.lamports, dados: a.data[0] }), fluxo }; }
// Sem o endereco da Helius em host_permissions, o Chrome manda um pedido de permissao (OPTIONS) antes de cada leitura, e ela conta os dois no limite: a leitura custa duas (medido em 30/12/2026). Quem estiver sem a permissao le na metade do ritmo.
export const DA_REDE = 'https://*.helius-rpc.com/*';
// pede: busca o link no servidor. quer: esta pessoa le pela propria conexao? geral: moeda fora da pump, que so o servidor sabe ler.
export function criaPropria({ pede, pode = async () => true, quer = () => true, geral = () => false, W = globalThis.WebSocket, busca = (...a) => fetch(...a), descanso = 30000 }) {
  const link = { url: '', fio: '', so: null, pediu: 0, ate: 0 }; /* so: o servidor pode dizer que leituras cada um faz sozinho. Sem isso, todas */ const ritmo = criaRitmo(); let P = null; let usoEm = 0; let tombos = []; const conta = { ok: 0, cheio: 0, erro: 0, volta: 0 };
  const desmonta = () => { const p = P; P = null; p?.casa.fecha(); p?.donos.fecha(); };
  function tropeca() { const t = Date.now(); tombos = [...tombos.filter((x) => t - x < 8000), t]; conta.erro += 1; if (tombos.length >= 4) { tombos = []; conta.volta += 1; link.ate = t + descanso; desmonta(); } }
  async function rpc(method, params, { pressa = true } = {}) {
    for (let i = 0; ; i += 1) {
      if (!link.url || Date.now() < link.ate) throw falha(); await ritmo.vez(pressa, pressa ? 2500 : 9000);
      let r; try { r = await busca(link.url, { method: 'POST', credentials: 'omit', cache: 'no-store', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(pressa ? 3000 : 8000) }); } catch (e) { conta.ultimo = `${method} ${e.name}`; /* a recusa por excesso pode chegar ao navegador como falha de rede: espera e tenta mais uma vez antes de contar como tropeco */ if (e.name !== 'TimeoutError' && i < 1) { conta.cheio += 1; ritmo.freia(500); continue; } tropeca(); throw falha(); }
      if (r.status === 429) { conta.cheio += 1; ritmo.freia(500); if (i < 1) continue; tropeca(); throw falha(); }
      const j = await r.json().catch(() => null); if (j?.result !== undefined) { conta.ok += 1; tombos = []; return j.result; }
      const oque = JSON.stringify(j?.error || ''); conta.ultimo = `${method} ${r.status} ${oque.slice(0, 90)}`; /* a rede recusou esta transacao: a conexao esta boa, e quem pediu precisa do motivo. "No record of a prior credit" e carteira vazia, e nao cota acabada */ if (/simulation failed|prior credit/i.test(oque)) throw Object.assign(falha(), { recusa: oque }); if ([401, 403].includes(r.status) || /credit|max usage|unauthorized|invalid api key/i.test(oque)) { link.url = ''; link.pediu = Date.now(); desmonta(); } else tropeca(); throw falha();
    }
  }
  function monta() {
    const le = (pressa) => async (q) => { const r = await rpc('getMultipleAccounts', [q, { encoding: 'base64', commitment: 'processed' }], { pressa }); return { slot: r.context.slot, contas: r.value }; }; const calmo = (m, p) => rpc(m, p, { pressa: false });
    // Dois fios: em cada um a rede aceita 3 assinaturas por segundo. O da moeda nunca espera o dos donos.
    const casa = criaVivo(link.fio, { W, porS: 3, valor: quantoTem, le: le(true) }); const donos = criaVivo(link.fio, { W, porS: 3, junta: 1200, le: le(false) }); const deCasa = criaContas({ rpc, fundo: calmo }, casa); const deDonos = criaContas({ rpc: calmo, fundo: calmo }, donos);
    return { casa, donos, ja: deCasa.ja, calmas: deCasa.calmas, solta: le(true), grandes: criaGrandes(calmo, deDonos.calmas, async () => null, (E) => donos.todas(E)), bolso: criaBolso(calmo), dia: criaDia({ rpc: calmo }) };
  }
  const usa = () => { usoEm = Date.now(); if (!link.url || usoEm < link.ate) throw falha(); return (P ||= monta()); };
  setInterval(() => { if (P && Date.now() - usoEm > 45000) desmonta(); }, 15000).unref?.();
  const mintDe = new Map(); const vistos = new Map(); let nV = 0; const anota = (velha, x) => { const nova = DAQUI + (nV += 1); vistos.delete(velha); vistos.set(nova, x); if (vistos.size > 300) vistos.delete(vistos.keys().next().value); return nova; };
  const rotas = {
    async contas({ enderecos, calma }) { if (enderecos.includes('')) throw Object.assign(new Error('No market found for this coin yet'), { final: true }); const p = usa(); if (enderecos.length > 40) return arruma(await p.solta(enderecos), enderecos); return arruma(await (calma === true ? p.calmas : p.ja)(enderecos), enderecos, p.casa.fluxo(enderecos)); },
    // Segura ate a moeda, o saldo ou um dos donos mudar, ou o tempo acabar. O numero devolvido diz o que esta aba ja viu dos dois fios.
    async vive({ enderecos, mint, versao = 0, espera = 2500 }) {
      const { casa, donos, grandes } = usa(); const G = mint ? grandes.vigia(mint) : []; casa.olha(enderecos, { ja: true }); if (G.length) donos.olha(G, { ja: true, calma: true });
      const v = vistos.get(versao); const ms = Math.max(200, Math.min(3000, Number(espera) || 0));
      // O fio desta moeda leva uns 3 s para ficar de pe. Ate la, olha a rede de 0,3 em 0,3 s: quem compra logo depois de abrir a moeda ve a posicao na hora.
      if (v && !casa.todas(enderecos)) { const fim = Date.now() + ms; let k = v.k; const olha = async (le) => { const r = await le(enderecos); const n = r.contas.map((a) => (a ? `${a.lamports}${a.data[0]}` : '-')).join(); const outra = k !== undefined && n !== k; k = n; return outra ? { versao: anota(versao, { c: casa.versaoDe(enderecos) || v.c, d: v.d, k }), mudou: true, grande: false, vivo: true, ...arruma(r, enderecos, casa.fluxo(enderecos)) } : null; }; while (Date.now() < fim && !casa.todas(enderecos)) { const t = Date.now(); const z = await olha(usa().solta); if (z) return z; await dorme(Math.max(0, 300 - (Date.now() - t))); } v.k = k; if (casa.todas(enderecos)) { const z = await olha(usa().ja); if (z) return z; } else return { versao: anota(versao, { c: v.c, d: v.d, k }), mudou: false, grande: false, vivo: false }; }
      const de = v || { c: casa.versaoDe(enderecos) || 1, d: donos.versaoDe(G) || 1 }; if (v) await Promise.race([casa.ate(enderecos, v.c, ms), ...(G.length ? [donos.ate(G, v.d, ms)] : [])]);
      await casa.assenta(enderecos); const c = Math.max(de.c, casa.versaoDe(enderecos)); const d = Math.max(de.d, donos.versaoDe(G)); const nova = anota(versao, { c, d });
      const r = { versao: nova, mudou: !!v && c > v.c, grande: !!v && d > v.d, vivo: casa.todas(enderecos) }; if (r.grande) r.grandes = await grandes.agora(mint).catch(() => null); if (r.mudou && r.vivo) { try { Object.assign(r, await rotas.contas({ enderecos })); } catch { /* a extensao le de novo */ } } return r;
    },
    async grandes({ mint, mercado }) { return usa().grandes({ mint, mercado }); }, async bolso(p) { return usa().bolso(p); },
    async dia({ donos, desde }) { const p = usa(); const L = await Promise.all([...new Set(donos)].map((dono) => p.dia({ dono, desde }))); if (L.some((x) => x.lendo)) return { lendo: true }; return L.reduce((a, x) => ({ sol: a.sol + x.sol, vendas: a.vendas + x.vendas, semCusto: a.semCusto + x.semCusto, falhas: a.falhas + x.falhas }), { sol: 0, vendas: 0, semCusto: 0, falhas: 0 }); },
    // A prova da ordem, sem assinatura. Mesma resposta da rota do servidor, menos `antes`, que la diz se outra pessoa ja provou.
    async simula({ tx, contas = [] }) { usa(); const v = await rpc('simulateTransaction', [tx, { encoding: 'base64', sigVerify: false, replaceRecentBlockhash: true, commitment: 'processed', accounts: { encoding: 'base64', addresses: contas } }]); return { antes: false, slot: v.context.slot, erro: v.value.err, calculo: v.value.unitsConsumed, logs: (v.value.logs || []).filter((l) => /Error|insufficient/i.test(l)).slice(-2), contas: v.value.accounts?.map((a) => a && { lamports: a.lamports, dados: a.data[0] }) }; },
    async moeda({ endereco }) {
      if (mintDe.has(endereco)) return mintDe.get(endereco); usa(); const le = async (e) => (await rpc('getAccountInfo', [e, { encoding: 'base64' }])).value; const a = await le(endereco); let r = null; if (a?.owner.startsWith('Token')) r = { mint: endereco, prog: a.owner };
      else if (a?.owner === PUMP) for (const programId of PROGS) { const v = (await rpc('getTokenAccountsByOwner', [endereco, { programId }, { encoding: 'jsonParsed' }])).value[0]; if (v) { r = { mint: v.account.data.parsed.info.mint, prog: programId }; break; } }
      else if (a?.owner === POOLS) { const b = bytes(a.data[0]); const [x, y] = [43, 75].map((o) => para58(b.subarray(o, o + 32))); const mint = y === SOL ? x : x === SOL ? y : null; const c = mint && (await le(mint)); if (c?.owner.startsWith('Token')) r = { mint, prog: c.owner }; }
      if (!r) throw falha('ask the server'); if (mintDe.size > 3000) mintDe.clear(); mintDe.set(endereco, r); return r;
    },
  };
  let vem = null; const pega = () => { if (vem) return vem; if (link.pediu && Date.now() - link.pediu < 60000) return null; link.pediu = Date.now(); vem = pede().then((r) => { if (/^https:\/\/|^http:\/\/127\.0\.0\.1/.test(r?.url || '')) Object.assign(link, { url: r.url, fio: r.fio, so: Array.isArray(r.so) ? new Set(r.so) : null, ate: 0 }); return pode().then((sim) => ritmo.muda(sim ? 4.6 : 2.3)); }).catch(() => { link.pediu = Date.now() - 50000; }).finally(() => { vem = null; }); return vem; };
  return { rotas, rpc, conta: () => ({ ...conta, fila: ritmo.espera(), ligada: !!link.url && Date.now() >= link.ate, casa: P?.casa.saude(), donos: P?.donos.saude() }), fecha: desmonta,
    // Na primeira leitura espera o link chegar, no maximo 0,7 s: comecar pelo servidor e trocar de fonte logo depois fazia a primeira compra aparecer 3 s mais tarde.
    async serve(cfg, rota, corpo) { if (!Object.hasOwn(rotas, rota)) return false; if (!quer(cfg)) { if (P) desmonta(); return false; } if (corpo?.livre || corpo?.geral || (corpo?.mint && geral(corpo.mint))) return false; if (!link.url) { await Promise.race([pega(), dorme(700)]); if (!link.url) return false; } if (link.so && !link.so.has(rota)) return false; return Date.now() >= link.ate; } };
}
