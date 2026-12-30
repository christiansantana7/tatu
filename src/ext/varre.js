// Acha, entre as moedas com o mesmo ticker e o mesmo nome, a mais antiga (OG) e a de maior valor de mercado (Principal). So dado publico, em dois lugares que a extensao ja podia ler.
// A busca da pump traz a data de criacao de verdade e inclui moeda morta e de fora da pump. Da mais antiga para a mais nova, a primeira igual e a OG. Por valor, a ordem dela nao e exata: o maior quem calcula somos nos. O DexScreener diz a liquidez, que separa valor de verdade de valor inventado.
// Medido em 30/12/2026: a da pump aceita 120 pedidos por minuto, 50 por pagina, ate a posicao 500.
import { deVerdade, irmas, maior, maisAntiga, norma, situa } from '../core/og.js';
const DEX = 'https://api.dexscreener.com'; const PUMP = 'https://frontend-api-v3.pump.fun/coins/search-v2'; const PAGINAS = 10;
const dorme = (ms) => new Promise((z) => setTimeout(z, ms));
// Uma fila por lugar, com folga entre os pedidos, para a lista cheia nao estourar o limite deles. Quem a pessoa abriu passa na frente.
const fila = (ms) => { const Q = []; let anda = false; const roda = async () => { anda = true; while (Q.length) { Q.shift()(); await dorme(ms); } anda = false; }; return (url, ja) => new Promise((ok, ruim) => { const vai = () => fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(8000) }).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }).then(ok, ruim); if (ja) Q.unshift(vai); else Q.push(vai); if (!anda) roda(); }); };
const pedeDex = fila(260); const pedePump = fila(550);
// O mesmo nome de rede nos dois lugares.
const REDE = { 'eip155:1': 'ethereum', 'eip155:56': 'bsc', 'eip155:8453': 'base', 'eip155:4663': 'robinhood' }; const redeDe = (c) => (!c.mint?.startsWith('0x') ? 'solana' : REDE[c.chain_id] || c.chain_id);
const num = (v) => (Number.isFinite(Number(v)) ? Number(v) : 0);
const daPump = (c) => ({ mint: c.mint, simbolo: c.symbol, nome: c.name, criado: num(c.created_timestamp), valor: num(c.usd_market_cap), liquidez: num(c.canonical_pool_liquidity_usd), curva: c.program === 'pump' && c.complete === false, img: '', rede: redeDe(c) });
const doPar = (p) => ({ mint: p.baseToken?.address, simbolo: p.baseToken?.symbol, nome: p.baseToken?.name, criado: num(p.pairCreatedAt), valor: num(p.marketCap), liquidez: num(p.liquidity?.usd), curva: false, img: p.info?.imageUrl || '', rede: p.chainId });
// Uma moeda pode ter varios mercados: vale a data mais antiga, e o valor do mercado com mais liquidez.
export function junta(L) { const M = new Map(); for (const x of L) { if (!x.mint) continue; const a = M.get(x.mint); if (!a) { M.set(x.mint, { ...x }); continue; } if (x.criado && (!a.criado || x.criado < a.criado)) a.criado = x.criado; if (x.liquidez > a.liquidez) { a.liquidez = x.liquidez; if (x.valor) a.valor = x.valor; } a.curva ||= x.curva; a.img ||= x.img; } return [...M.values()]; }
const lePump = (j) => { if (!Array.isArray(j)) throw new Error('unexpected answer'); return j.map(daPump); }; const leDex = (j) => { const L = Array.isArray(j) ? j : j?.pairs || []; return L.map(doPar); };
const guardado = new Map(); const lembra = (k, ms, faz) => { const g = guardado.get(k); if (g && Date.now() < g.ate) return g.p; if (guardado.size > 3000) guardado.clear(); const p = faz(); guardado.set(k, { p, ate: Date.now() + ms }); p.catch(() => guardado.delete(k)); return p; };
// Sem o $ e a pontuacao das pontas: "$PNUT" na busca da pump devolve outra coisa.
const termo = (t) => String(t).trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || String(t).trim();
const pede = (q, i, ordem, ms, ja) => lembra(`${ordem}|${q.toLowerCase()}|${i}`, ms, () => pedePump(`${PUMP}?searchTerm=${encodeURIComponent(q)}&offset=${i * 50}&limit=50&sort=${ordem === 'valor' ? 'market_cap&order=DESC' : 'created_timestamp&order=ASC'}&includeNsfw=true`, ja).then(lePump));
async function quem(mint, ja) { const minha = (L) => junta(L).find((x) => x.mint.toLowerCase() === mint.toLowerCase()); return minha(await pedePump(`${PUMP}?searchTerm=${mint}&offset=0&limit=5&includeNsfw=true`, ja).then(lePump, () => [])) || minha(await pedeDex(`${DEX}/latest/dex/tokens/${mint}`, ja).then(leDex, () => [])); }
// O grupo inteiro serve para todas as copias, entao fica guardado por ticker e nome.
const familia = (eu, ja) => lembra(`grupo|${eu.rede}|${norma(eu.simbolo)}|${norma(eu.nome)}`, 300000, async () => {
  const q = termo(eu.nome); let L = []; const poe = (P) => { const X = P.filter((x) => irmas(x, eu)); L = junta([...L, ...X]); return X.length; }; let inteira = false; let achou = false;
  for (let i = 0; i < 3 && !inteira && !achou; i += 1) { const P = await pede(q, i, 'valor', 300000, ja); achou = poe(P) > 0; inteira = P.length < 50; } let og = inteira ? maisAntiga(L) : null;
  for (const t of inteira ? [] : [...new Set([q, termo(eu.simbolo)].map((x) => x.toLowerCase()))]) { for (let i = 0; i < PAGINAS && !og; i += 1) { const P = await pede(t, i, 'idade', 1800000, ja); if (poe(P)) og = maisAntiga(L); if (P.length < 50) break; } if (og) break; }
  // Quem lidera sem prova de mercado passa pelo DexScreener antes de levar o titulo.
  const T = [...L].sort((a, b) => b.valor - a.valor); const duvida = T.slice(0, 30).filter((x) => x.valor > 0 && !deVerdade(x) && x.valor > (maior(L)?.valor || 0)); if (duvida.length) poe(await pedeDex(`${DEX}/tokens/v1/${eu.rede}/${duvida.map((x) => x.mint).join(',')}`, ja).then(leDex, () => []));
  return { og, principal: achou || inteira ? maior(L) : null, total: new Set([...L.map((x) => x.mint), eu.mint]).size };
});
const V = new Map(); let correndo = 0;
// O que ja se sabe, sem esperar. undefined: ainda procurando.
export const sabido = (mint) => V.get(mint)?.v;
// ja: a pessoa esta olhando esta moeda, passa na frente. Refaz a cada 5 min, porque o maior valor muda. Falhou: em 30 s.
export function varre(mint, ja = false) {
  const g = V.get(mint); if (g && Date.now() < g.ate) return g.p; if (V.size > 3000) V.clear(); const n = { v: g?.v, ate: Infinity }; correndo += 1;
  n.p = (async () => { const eu = await quem(mint, ja); if (!eu || !norma(eu.simbolo) || !norma(eu.nome)) return { sem: true, selo: '', caiu: true }; return { ...situa(eu, await familia(eu, ja)), criado: eu.criado }; })().catch(() => ({ sem: true, selo: '', caiu: true })).then((v) => { correndo -= 1; n.v = v.caiu && n.v ? n.v : v; n.ate = Date.now() + (v.caiu ? 30000 : 300000); return n.v; });
  V.set(mint, n); return n.p;
}
// Lista: poucas por vez, na ordem que a tela mandou. Quem saiu da vista nao ocupa a fila.
export function varreLista(L) { for (const m of L) { if (correndo >= 6) return; varre(m); } }
