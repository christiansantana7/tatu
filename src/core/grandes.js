// Quem segura muita moeda, quem lancou, e o que saiu dessas carteiras. So le a rede.
// Dev = quem assinou a criacao. O "criador" gravado na curva e quem recebe a taxa e pode ser outra pessoa.
import { bytes, u64de } from './bytes.js';
const SISTEMA = '11111111111111111111111111111111'; const WSOL = 'So11111111111111111111111111111111111111112'; const MAYHEM = 'BwWK17cbHxwWBKZkUYvzxLcNQ1YVyaFezduWbtm2de6s'; const QTD = 20; const LISTA_MS = 10000; const LE_MS = 900; const GUARDA_MS = 120000;
const A58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz'; const para58 = (b) => { let v = 0n; for (const x of b) v = v * 256n + BigInt(x); let t = ''; for (; v > 0n; v /= 58n) t = A58[Number(v % 58n)] + t; for (const x of b) { if (x) break; t = `1${t}`; } return t; };
// Endereco de programa (pool, cofre, trava) fica fora da curva: e assim que se separa mercado de gente, em qualquer lugar da Solana.
const PRIMO = 2n ** 255n - 19n; const pot = (b, e) => { let r = 1n; for (b %= PRIMO; e > 0n; e >>= 1n) { if (e & 1n) r = (r * b) % PRIMO; b = (b * b) % PRIMO; } return r; }; const DD = ((PRIMO - 121665n) * pot(121666n, PRIMO - 2n)) % PRIMO; const visto = new Map();
const de58 = (t) => { let v = 0n; for (const c of t) v = v * 58n + BigInt(A58.indexOf(c)); const o = new Uint8Array(32); for (let i = 31; i >= 0; i--) { o[i] = Number(v & 255n); v >>= 8n; } return o; };
export function ehGente(e) { if (visto.has(e)) return visto.get(e); const b = de58(e); let y = BigInt(b[31] & 127); for (let i = 30; i >= 0; i--) y = (y << 8n) | BigInt(b[i]); let r = false; if (y < PRIMO) { const y2 = (y * y) % PRIMO; const x2 = ((y2 + PRIMO - 1n) * pot(DD * y2 + 1n, PRIMO - 2n)) % PRIMO; r = x2 === 0n || pot(x2, (PRIMO - 1n) / 2n) === 1n; } if (/^1nc1nerator|^1{20}/.test(e)) r = false; if (visto.size > 20000) visto.clear(); visto.set(e, r); return r; }
// quem: diz quem lancou a moeda que nao nasceu na pump.
export function criaGrandes(rpc, contas, quem = async () => null, vivas = () => false) {
  const M = new Map(); const uma = (f) => { let p = null; return () => (p ||= f().finally(() => { p = null; })); };
  // Quem lancou e quem comprou no mesmo bloco. Nao muda nunca, entao le uma vez por moeda. Pode ser o proprio dev com outras carteiras, ou robo.
  // So transacao que deu certo: em moeda esperada, os robos mandam centenas que falham antes de ela nascer.
  async function nascimento(e) {
    let L = []; let t = null; let mais = null; for (let i = 0; i < 4; i++) { const r = await rpc('getTransactionsForAddress', [e.mint, { transactionDetails: 'full', sortOrder: 'asc', limit: 40, filters: { status: 'succeeded' }, encoding: 'jsonParsed', maxSupportedTransactionVersion: 1, ...(mais && { paginationToken: mais }) }]); L = L.concat(r.data || []); t ||= L.find((x) => x.meta?.logMessages?.some((l) => /Instruction: Create(V\d+)?$/.test(l)) && x.transaction.message.accountKeys.some((k) => k.pubkey === e.mint && k.signer)); mais = r.paginationToken; if (!t || !mais || !L.length || L.at(-1).slot > t.slot) break; }
    let dev = t?.transaction.message.accountKeys[0].pubkey; if (!t) { t = L.find((x) => x.transaction.message.accountKeys.some((k) => k.pubkey === e.mint && k.signer)); dev = (await quem(e.mint).catch(() => null)) || t?.transaction.message.accountKeys[0].pubkey || null; if (!t) return { dev, junto: new Map() }; } const J = new Map();
    for (const x of L) if (x.slot === t.slot && x.meta && !x.meta.err) { const antes = new Map((x.meta.preTokenBalances || []).map((b) => [b.accountIndex, BigInt(b.uiTokenAmount.amount)])); for (const b of x.meta.postTokenBalances || []) if (b.mint === e.mint && b.owner && b.owner !== dev && b.owner !== MAYHEM && !e.mercado.includes(b.owner) && BigInt(b.uiTokenAmount.amount) > (antes.get(b.accountIndex) || 0n)) J.set(x.transaction.message.accountKeys[b.accountIndex].pubkey, b.owner); }
    if (J.size) { const donos = [...new Set(J.values())].slice(0, 90); const w = (await contas(donos)).contas; const gente = new Set(donos.filter((o, i) => ehGente(o) && (!w[i] || w[i].owner === SISTEMA))); for (const [c, o] of J) if (!gente.has(o)) J.delete(c); } return { dev, junto: J };
  }
  async function lista(e) {
    const maiores = rpc('getTokenLargestAccounts', [e.mint, { commitment: 'processed' }]); maiores.catch(() => {});
    if (!e.junto) { const n = await nascimento(e).catch(() => null); if (n) { e.dev = n.dev; e.junto = n.junto; for (const [c, o] of n.junto) { e.dono.set(c, o); e.pessoa.set(o, true); } } }
    const [g, d] = await Promise.all([maiores, e.dev ? rpc('getTokenAccountsByOwner', [e.dev, { mint: e.mint }, { encoding: 'jsonParsed', commitment: 'processed' }]) : { value: [] }]);
    const novas = g.value.map((x) => x.address).filter((a) => !e.dono.has(a)); if (novas.length) { const v = (await contas(novas)).contas; v.forEach((a, i) => { const b = a && bytes(a.data[0]); const o = b?.length >= 72 && para58(b.subarray(32, 64)); if (o) e.dono.set(novas[i], o); }); const donos = [...new Set(novas.map((a) => e.dono.get(a)).filter((o) => o && !e.pessoa.has(o)))]; if (donos.length) { const w = (await contas(donos)).contas; donos.forEach((o, i) => e.pessoa.set(o, ehGente(o) && (!w[i] || w[i].owner === SISTEMA))); } }
    e.pools = g.value.filter((x) => { const o = e.dono.get(x.address); return o && !e.pessoa.get(o); }).reduce((a, x) => a + Number(x.amount), 0) / 1e6; for (const a of d.value) e.dono.set(a.pubkey, e.dev); if (e.dev) e.pessoa.set(e.dev, true);
    const vale = (a) => { const o = e.dono.get(a); return o && e.pessoa.get(o) && !e.mercado.includes(o); }; const top = g.value.map((x) => x.address).filter(vale).slice(0, QTD); const minhas = d.value.map((a) => a.pubkey); const agora = Date.now();
    for (const a of [...top, ...minhas, ...[...(e.junto?.keys() || [])].slice(0, 40)]) { const x = e.vigia.get(a) || { conta: a, dono: e.dono.get(a), tokens: null }; x.em = agora; e.vigia.set(a, x); } for (const [a, x] of e.vigia) if (agora - x.em > GUARDA_MS || e.vigia.size > 95) e.vigia.delete(a); e.listaEm = agora;
  }
  // Uma transacao se le uma vez so, mesmo que explique varias vendas seguidas da mesma carteira ou interesse a varias pessoas.
  const TX = new Map(); const txDe = (sig) => { let p = TX.get(sig); if (!p) { if (TX.size > 600) for (const k of [...TX.keys()].slice(0, 200)) TX.delete(k); p = rpc('getTransaction', [sig, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 1, commitment: 'confirmed' }]).then((t) => { if (!t) TX.delete(sig); return t; }, (x) => { TX.delete(sig); throw x; }); TX.set(sig, p); } return p; };
  // Venda pequena demais para virar aviso: menos de 0,5% do que esta no mercado e com os grandes, perto de 0,25% da moeda. O aviso comeca em 1%. A do dev sempre se explica.
  const pequena = (e, ev) => !ev.dev && ev.tokens < 0.005 * ((e.pools || 0) + [...e.vigia.values()].reduce((a, x) => a + (x.tokens || 0), 0));
  // Diz se a moeda voltou para o mercado (venda) ou so mudou de carteira. Custa de 2 a 5 leituras. Em 30/12/2026, explicando toda venda de 0,1%, uma pessoa sozinha numa moeda quente gastou a cota inteira do publico.
  async function explica(e, ev) {
    if (pequena(e, ev)) { ev.tipo = 'saiu'; return; } for (let i = 0; e.lendo >= 3 && i < 15; i += 1) await new Promise((z) => setTimeout(z, 200)); e.lendo += 1; try { await leVenda(e, ev); } finally { e.lendo -= 1; }
  }
  async function leVenda(e, ev) {
    for (let i = 0; i < 6; i++) { await new Promise((z) => setTimeout(z, 500 + i * 300)); try {
      const s = (await rpc('getSignaturesForAddress', [ev.conta, { limit: 4, commitment: 'confirmed' }])).filter((x) => !x.err && x.slot > ev.slotAntes); if (!s.length) continue; let vendeu = 0; let mudou = 0; let sol = 0;
      for (const x of s) { const t = await txDe(x.signature); if (!t) continue; const soma = (l, f) => (l || []).filter(f).reduce((a, b) => a + Number(b.uiTokenAmount.amount), 0) / 1e6; const dif = (f) => soma(t.meta.postTokenBalances, f) - soma(t.meta.preTokenBalances, f); const dele = -dif((b) => b.mint === e.mint && b.owner === ev.dono); if (dele <= 0) continue; const noMercado = dif((b) => b.mint === e.mint && (e.mercado.includes(b.owner) || (b.owner && b.owner !== ev.dono && !ehGente(b.owner)))); mudou += dele; if (noMercado > 0) { const parte = Math.min(dele, noMercado); vendeu += parte; const k = t.transaction.message.accountKeys.findIndex((q) => q.pubkey === e.mercado[0]); const saiuCurva = k >= 0 ? (t.meta.preBalances[k] - t.meta.postBalances[k]) / 1e9 : 0; const saiuPool = -dif((b) => b.mint === WSOL && b.owner === e.mercado[1]) / 1e3; const q = t.transaction.message.accountKeys.findIndex((z) => z.pubkey === ev.dono); const veio = (q >= 0 ? (t.meta.postBalances[q] - t.meta.preBalances[q]) / 1e9 : 0) + dif((b) => b.mint === WSOL && b.owner === ev.dono) / 1e3; sol += saiuCurva > 0 || saiuPool > 0 ? (Math.max(saiuCurva, saiuPool) * parte) / noMercado : Math.max(0, veio); } }
      if (!mudou) continue; ev.tipo = vendeu >= mudou * 0.5 ? 'vendeu' : 'transferiu'; if (ev.tipo === 'vendeu' && sol > 0) ev.sol = sol; return; } catch (x) { if (/Too many people/.test(x?.message || '')) break; /* cota cheia: insistir so piora. O resto tenta de novo */ } }
    ev.tipo = 'saiu';
  }
  async function le(e) {
    const juntos = new Set(e.junto?.values() || []); const quais = [...e.vigia.keys()]; if (quais.length) { const r = await contas(quais); const agora = Date.now(); if (r.slot < e.slot) { e.em = agora; return; } const slotAntes = e.slot; e.slot = r.slot;
      r.contas.forEach((a, i) => { const x = e.vigia.get(quais[i]); if (!x) return; const t = a ? Number(u64de(bytes(a.data[0]), 64)) / 1e6 : 0; if (x.tokens !== null && t < x.tokens * 0.999) { const ev = { id: `${x.conta.slice(0, 8)}-${e.slot}`, conta: x.conta, dono: x.dono, dev: x.dono === e.dev, junto: juntos.has(x.dono), tokens: x.tokens - t, parte: 1 - t / x.tokens, em: agora, tipo: 'vendo', slotAntes }; e.eventos.push(ev); explica(e, ev); } x.tokens = t; }); e.eventos = e.eventos.filter((v) => agora - v.em < GUARDA_MS).slice(-20); }
    e.em = Date.now();
  }
  const pede = async ({ mint, mercado }) => {
    let e = M.get(mint); if (!e) { if (M.size > 200) for (const [k, v] of M) if (Date.now() - v.uso > 60000) M.delete(k); e = { mint, mercado, dev: undefined, junto: null, dono: new Map(), pessoa: new Map(), vigia: new Map(), eventos: [], slot: 0, em: 0, listaEm: 0, lendo: 0 }; e.lista = uma(() => lista(e)); e.le = uma(() => le(e)); M.set(mint, e); } e.uso = Date.now(); if (!e.listaEm) await e.lista(); else if (Date.now() - e.listaEm > LISTA_MS) e.lista().catch(() => {}); if (Date.now() - e.em > (e.vigia.size && vivas([...e.vigia.keys()]) ? 100 : LE_MS)) await e.le();
    return resposta(e);
  };
  const resposta = (e) => {
    const l = [...e.vigia.values()].filter((x) => x.tokens > 0); const por = new Map(); for (const x of l) por.set(x.dono, (por.get(x.dono) || 0) + x.tokens); const juntos = new Set(e.junto?.values() || []); const top = [...por].filter(([d]) => d !== e.dev).sort((a, b) => b[1] - a[1]).slice(0, QTD);
    return { agora: Date.now(), pools: e.pools || 0, dev: e.dev ? { dono: e.dev, tokens: por.get(e.dev) || 0 } : null, junto: e.junto ? { n: juntos.size, tem: [...juntos].filter((o) => (por.get(o) || 0) > 0).length, tokens: [...juntos].reduce((a, o) => a + (por.get(o) || 0), 0) } : null, top: top.map(([dono, tokens]) => ({ dono, tokens, junto: juntos.has(dono) })), eventos: e.eventos.map(({ slotAntes, conta, ...v }) => v) };
  };
  // As contas do dev e dos maiores desta moeda, para o fio avisar quando uma mexer, e a resposta pronta nessa hora.
  pede.agora = async (mint) => { const e = M.get(mint); if (!e?.listaEm) return null; await e.le(); return resposta(e); };
  // As contas do dev primeiro: no link de cada pessoa a rede aceita 3 por segundo, e a venda dele e o aviso que mais importa.
  pede.vigia = (mint) => { const e = M.get(mint); if (!e) return []; const L = [...e.vigia.keys()]; const vez = (a) => (e.dono.get(a) === e.dev ? 0 : 1); return e.dev ? L.sort((a, b) => vez(a) - vez(b)) : L; }; return pede;
}
