// Monta a transacao v0 na mao, para saber exatamente o que vai assinado. Sem biblioteca de carteira.
const A = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
export function de58(t) { let v = 0n; for (const c of t) { const i = A.indexOf(c); if (i < 0) throw new Error('invalid address'); v = v * 58n + BigInt(i); } const o = []; for (; v > 0n; v >>= 8n) o.unshift(Number(v & 255n)); for (const c of t) { if (c !== '1') break; o.unshift(0); } return Uint8Array.from(o); }
export function para58(b) { let v = 0n; for (const x of b) v = v * 256n + BigInt(x); let t = ''; for (; v > 0n; v /= 58n) t = A[Number(v % 58n)] + t; for (const x of b) { if (x) break; t = `1${t}`; } return t; }
const P = 2n ** 255n - 19n; const pot = (b, e) => { let r = 1n; for (b %= P; e > 0n; e >>= 1n) { if (e & 1n) r = (r * b) % P; b = (b * b) % P; } return r; }; const D = ((P - 121665n) * pot(121666n, P - 2n)) % P;
function naCurva(b) { let y = BigInt(b[31] & 127); for (let i = 30; i >= 0; i -= 1) y = (y << 8n) | BigInt(b[i]); if (y >= P) return false; const y2 = (y * y) % P; const x2 = ((y2 + P - 1n) * pot(D * y2 + 1n, P - 2n)) % P; return x2 === 0n || pot(x2, (P - 1n) / 2n) === 1n; }
const guardado = new Map();
export async function pda(sementes, programa) {
  const s = sementes.map((x) => (typeof x === 'string' ? new TextEncoder().encode(x) : x)); const k = `${programa}|${s.map((x) => para58(x)).join('|')}`; if (guardado.has(k)) return guardado.get(k);
  for (let n = 255; n >= 0; n -= 1) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', Uint8Array.from([...s.flatMap((x) => [...x]), n, ...de58(programa), ...new TextEncoder().encode('ProgramDerivedAddress')]))); if (!naCurva(h)) { const e = para58(h); if (guardado.size > 5000) guardado.clear(); guardado.set(k, e); return e; } }
  throw new Error('no PDA');
}
export const u64 = (v) => { const b = new Uint8Array(8); new DataView(b.buffer).setBigUint64(0, BigInt(v), true); return b; };
export const u32 = (v) => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v, true); return b; };
const curto = (v) => { const o = []; for (;;) { const x = v & 127; v >>= 7; if (!v) { o.push(x); return o; } o.push(x | 128); } };
// instrucao: { programa, contas: [[endereco, escreve, assina]], dados }
// tabelas: [{ endereco, lista }]. Conta que esta numa tabela da rede vai como numero de 1 byte, e a ordem fica menor.
// Quem diz o que ha em cada tabela e o servidor, e na rede pode haver outra conta naquele numero. Por isso uma conta so vai por tabela se TODA instrucao que a usa deixar, em `soltas`: true (instrucao que ja veio do servidor) ou a lista das que o proprio programa confere. O resto, como conta da pessoa e destino de dinheiro, vai escrito por extenso.
// `presas` vence `soltas`: numa instrucao do servidor, as contas da pessoa que foram conferidas.
const podeSoltar = (i, e) => !i.presas?.includes(e) && (i.soltas === true || !!i.soltas?.includes(e));
export function mensagem(pagador, instrucoes, blockhash, tabelas = []) {
  const m = new Map([[pagador, [true, true]]]);
  for (const i of instrucoes) { for (const [e, w, s] of i.contas) { const a = m.get(e) || [false, false]; m.set(e, [a[0] || !!w, a[1] || !!s]); } if (!m.has(i.programa)) m.set(i.programa, [false, false]); }
  const fixas = new Set(instrucoes.flatMap((i) => [i.programa, ...i.contas.map(([e]) => e).filter((e) => !podeSoltar(i, e))])); const T = tabelas.map((t) => ({ endereco: t.endereco, w: [], r: [] })); for (const [e, [w, s]] of [...m]) { if (s || fixas.has(e)) continue; const j = tabelas.findIndex((t) => t.lista.includes(e)); if (j >= 0) { T[j][w ? 'w' : 'r'].push([e, tabelas[j].lista.indexOf(e)]); m.delete(e); } } const U = T.filter((t) => t.w.length + t.r.length);
  const ordem = ([, [w, s]]) => (s ? 0 : 2) + (w ? 0 : 1); const k = [...m].map((x, i) => [x, i]).sort((a, b) => ordem(a[0]) - ordem(b[0]) || a[1] - b[1]).map(([x]) => x);
  const idx = new Map([...k.map(([e]) => e), ...U.flatMap((t) => t.w.map(([e]) => e)), ...U.flatMap((t) => t.r.map(([e]) => e))].map((e, i) => [e, i])); const as = k.filter(([, f]) => f[1]).length;
  return Uint8Array.from([128, as, k.filter(([, f]) => f[1] && !f[0]).length, k.filter(([, f]) => !f[1] && !f[0]).length, ...curto(k.length), ...k.flatMap(([e]) => [...de58(e)]), ...de58(blockhash), ...curto(instrucoes.length),
    ...instrucoes.flatMap((i) => [idx.get(i.programa), ...curto(i.contas.length), ...i.contas.map(([e]) => idx.get(e)), ...curto(i.dados.length), ...i.dados]), U.length, ...U.flatMap((t) => [...de58(t.endereco), ...[t.w, t.r].flatMap((l) => [...curto(l.length), ...l.map(([, n]) => n)])])]);
}
export const transacao = (msg, assinatura = new Uint8Array(64)) => { if (msg[1] !== 1) throw new Error('only one signature'); const t = Uint8Array.from([1, ...assinatura, ...msg]); if (t.length > 1232) throw new Error(`transaction too big: ${t.length} bytes`); return t; };
export const b64 = (b) => btoa(String.fromCharCode(...b));
