// Procura, pelo ticker e pelo nome, moeda criada antes. So dado publico, em dois lugares que a extensao ja podia ler.
// A busca da pump traz a data de criacao de verdade e vem da mais antiga para a mais nova (inclui moeda morta e de fora da pump): da para varrer ate a data da propria moeda e ter certeza. A do DexScreener devolve 30 mercados sem ordem: so ajuda a achar, nunca prova que nao ha outra. Medido em 30/12/2026: a da pump aceita 120 pedidos por minuto, 50 por pagina, ate a posicao 500.
import { comparaIdade, norma } from '../core/og.js';
const DEX = 'https://api.dexscreener.com'; const PUMP = 'https://frontend-api-v3.pump.fun/coins/search-v2';
const dorme = (ms) => new Promise((z) => setTimeout(z, ms));
// Uma fila por lugar, com folga entre os pedidos, para a lista cheia nao estourar o limite deles. Quem a pessoa abriu passa na frente.
const fila = (ms) => { const Q = []; let anda = false; const roda = async () => { anda = true; while (Q.length) { Q.shift()(); await dorme(ms); } anda = false; }; return (url, ja) => new Promise((ok, ruim) => { const vai = () => fetch(url, { credentials: 'omit', signal: AbortSignal.timeout(8000) }).then((r) => { if (!r.ok) throw new Error(`HTTP ${r.status}`); return r.json(); }).then(ok, ruim); if (ja) Q.unshift(vai); else Q.push(vai); if (!anda) roda(); }); };
const pedeDex = fila(260); const pedePump = fila(550); const PAGINAS = 6;
// O mesmo nome de rede nos dois lugares.
const REDE = { 'eip155:1': 'ethereum', 'eip155:56': 'bsc', 'eip155:8453': 'base', 'eip155:4663': 'robinhood' }; const redeDe = (c) => (!c.mint?.startsWith('0x') ? 'solana' : REDE[c.chain_id] || c.chain_id);
const doPar = (p) => ({ mint: p.baseToken?.address, simbolo: p.baseToken?.symbol, nome: p.baseToken?.name, criado: Number(p.pairCreatedAt) || 0, img: p.info?.imageUrl || '', rede: p.chainId });
const daPump = (c) => ({ mint: c.mint, simbolo: c.symbol, nome: c.name, criado: Number(c.created_timestamp) || 0, img: '', rede: redeDe(c) });
// Uma moeda pode ter varios mercados: vale o mais antigo.
export function junta(L) { const M = new Map(); for (const x of L) { if (!x.mint) continue; const a = M.get(x.mint); if (!a) M.set(x.mint, { ...x }); else { if (x.criado && (!a.criado || x.criado < a.criado)) a.criado = x.criado; a.img ||= x.img; a.nome ||= x.nome; a.simbolo ||= x.simbolo; } } return [...M.values()]; }
const lePump = (j) => { const L = Array.isArray(j) ? j : j?.coins; if (!Array.isArray(L)) throw new Error('unexpected answer'); return L.map(daPump); }; const leDex = (j) => { const L = Array.isArray(j) ? j : j?.pairs ?? (j && 'pairs' in j ? [] : null); if (!Array.isArray(L)) throw new Error('unexpected answer'); return L.map(doPar); };
const guardado = new Map(); const lembra = (k, ms, faz) => { const g = guardado.get(k); if (g && Date.now() < g.ate) return g.p; if (guardado.size > 3000) guardado.clear(); const p = faz(); guardado.set(k, { p, ate: Date.now() + ms }); p.catch(() => guardado.delete(k)); return p; };
// Sem o $ e a pontuacao das pontas: "$PNUT" na busca da pump devolve outra coisa.
const termo = (t) => String(t).trim().replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '') || String(t).trim();
const pagina = (q, i, ja) => lembra(`pump|${q.toLowerCase()}|${i}`, 600000, () => pedePump(`${PUMP}?searchTerm=${encodeURIComponent(q)}&offset=${i * 50}&limit=50&sort=created_timestamp&order=ASC&includeNsfw=true`, ja).then(lePump)); const noDex = (q, ja) => lembra(`dex|${q.toLowerCase()}`, 600000, () => pedeDex(`${DEX}/latest/dex/search?q=${encodeURIComponent(q)}`, ja).then(leDex));
async function quem(mint, ja) { const R = await Promise.allSettled([pedePump(`${PUMP}?searchTerm=${mint}&offset=0&limit=5&includeNsfw=true`, ja).then(lePump), pedeDex(`${DEX}/latest/dex/tokens/${mint}`, ja).then(leDex)]); return junta(R.filter((r) => r.status === 'fulfilled').flatMap((r) => r.value)).find((x) => x.mint.toLowerCase() === mint.toLowerCase()); }
// Para quando acha uma com ticker e nome iguais, ou quando passa da data da propria moeda. So a varredura completa dos dois termos prova que nao ha outra.
async function procura(eu, ja) {
  const Q = [...new Map([eu.simbolo, eu.nome].filter((x) => norma(x)).map((x) => [norma(x), termo(x)])).values()]; let L = []; const poe = (P) => { L = junta([...L, ...P.filter((x) => x.rede === eu.rede)]); return comparaIdade(eu, L); }; let v = { estado: 'sem' }; let tudo = true; let caiu = false;
  const D = Promise.all(Q.map((q) => noDex(q, ja).catch(() => [])));
  for (const q of Q) { let fim = false; for (let i = 0; i < PAGINAS && !fim; i += 1) { const P = await pagina(q, i, ja).catch(() => null); if (!P) { caiu = true; break; } v = poe(P); if (v.estado === 'velha') return v; fim = P.length < 50 || P.at(-1).criado >= eu.criado; } tudo &&= fim; }
  v = poe((await D).flat()); return v.estado === 'limpa' && !tudo ? { estado: 'sem', demais: !caiu } : v;
}
const V = new Map();
// O que ja se sabe, sem esperar. undefined: ainda procurando.
export const sabido = (mint) => V.get(mint)?.v;
// dica: a data que o servidor ja disse. Achou outra antes: nao muda mais. Nao achou: olha de novo em meia hora. Falhou: em 30 s. Ticker comum demais para varrer inteiro: meia hora.
export function varre(mint, ja = false, dica = 0) {
  const g = V.get(mint); if (g && Date.now() < g.ate) return g.p; if (V.size > 3000) V.clear(); const n = { v: g?.v, ate: Infinity };
  n.p = (async () => { const eu = await quem(mint, ja); if (!eu) return { estado: 'sem' }; const D = [eu.criado, dica].filter((x) => x > 0); return D.length && (norma(eu.simbolo) || norma(eu.nome)) ? procura({ ...eu, criado: Math.min(...D) }, ja) : { estado: 'sem' }; })().catch(() => ({ estado: 'sem' })).then((v) => { n.v = v; n.ate = Date.now() + (v.estado === 'velha' ? 21600000 : v.estado === 'sem' && !v.demais ? 30000 : 1800000); return v; });
  V.set(mint, n); return n.p;
}
