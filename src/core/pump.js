import { de58, para58, pda, u32, u64 } from './tx.js'; import { compraNaCurva, minimoAceito, vendaNoPool } from './provado.js'; // as contas sao escritas pelo Lean, a partir do que foi provado

export const PUMP = '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P'; export const WSOL = 'So11111111111111111111111111111111111111112'; export const SISTEMA = '11111111111111111111111111111111';
const TOKEN = 'TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA'; const TOKEN22 = 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb'; const ATA = 'ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL'; const CALCULO = 'ComputeBudget111111111111111111111111111111';
export const TAXAS = '8Wf5TiAheLUqBrKXeYg2JtAFFMWtKdG2BSFgqUcPVwTt';
export const RECOMPRA = ["5YxQFdt3Tr9zJLvkFccqXVUwhdTWJQc1fFg2YPbxvxeD", "9M4giFFMxmFGXtc3feFzRai56WbBqehoSeRE5GK7gf7", "GXPFM2caqTtQYC2cJ5yJRi9VDkpsYZXzYdwYpGnLmtDL", "3BpXnfJaUTiwXnJNe7Ej1rcbzqTTQUvLShZaWazebsVR", "5cjcW9wExnJJiqgLjq7DEG75Pm6JBgE1hNv4B2vHXUW6", "EHAAiTxcdDwQ3U4bU6YcMsQGaekdzLS3B5SmYo46kJtL", "5eHhjP8JaYkz83CWwvGU2uMUXefd3AazWGx4gpcuEEYD", "A7hAgCzFw14fejgCp387JUJRMNyz4j89JKnhtKU8piqW"];
export const TAXA_BPS = 125n; // 1,25% na curva; a folga para outra taxa fica no slippage
const DISC = { compra: 'e1f7501ed5b38488', venda: '1c92de7726c469d5' };
const hex = (s) => Uint8Array.from(s.match(/../g).map((x) => parseInt(x, 16)));
export const ata = (dono, mint, prog) => pda([de58(dono), de58(prog), de58(mint)], ATA);
export const enderecoCurva = (mint) => pda(['bonding-curve', de58(mint)], PUMP);

// Offsets da BondingCurve no IDL oficial da pump.
export function leCurva(d) {
  if ([...d.slice(0, 8)].map((x) => x.toString(16).padStart(2, '0')).join('') !== '17b7f83760d8ac60') return null;
  // Conta de antes de a pump guardar criador e par (a de 2024 tem 49 bytes): o que falta e zero, e zero no par e SOL. Sem isto o Buy trava nessas moedas.
  if (d.length < 151) { const cheia = new Uint8Array(151); cheia.set(d); d = cheia; } // eslint-disable-line no-param-reassign
  const v = new DataView(d.buffer, d.byteOffset, d.byteLength); const par = para58(d.slice(83, 115));
  return { vTok: v.getBigUint64(8, true), vSol: v.getBigUint64(16, true), rTok: v.getBigUint64(24, true), rSol: v.getBigUint64(32, true), completa: d[48] === 1, mayhem: d[81] === 1, cashback: d[82] === 1, criador: para58(d.slice(49, 81)), par, taxaCriador: d.length >= 123 ? v.getBigUint64(115, true) : 0n, emSol: par === SISTEMA || par === WSOL };
}
export const cotaCompra = (c, lamports) => compraNaCurva(c.vTok, c.vSol, c.rTok, TAXA_BPS, lamports);
export const cotaVenda = (c, tokens) => vendaNoPool(c.vTok, c.vSol, TAXA_BPS, tokens);
// Em moeda Mayhem o preco mostra mais SOL do que a curva tem: a venda acima do SOL real falha inteira.
export const temSaida = (c, tokens) => (tokens * c.vSol) / (c.vTok + tokens) <= c.rSol;
export function maximoVendavel(c, tokens) { if (temSaida(c, tokens)) return tokens; if (c.rSol >= c.vSol) return tokens; const t = (c.rSol * c.vTok) / (c.vSol - c.rSol); return (t * 995n) / 1000n; }
export const comSlippage = (v, pct) => minimoAceito(v, BigInt(Math.round((100 - pct) * 100)));

export const limite = (cu, marcas = []) => ({ programa: CALCULO, contas: marcas.map((m) => [m, 0, 0]), dados: Uint8Array.from([2, ...u32(cu)]) });
export const preco = (sol, cu) => ({ programa: CALCULO, contas: [], dados: Uint8Array.from([3, ...u64(Math.floor((sol * 1e15) / cu))]) });
export const manda = (de, para, lamports) => ({ programa: SISTEMA, contas: [[de, 1, 1], [para, 1, 0]], dados: Uint8Array.from([...u32(2), ...u64(lamports)]) });
export const avancaNonce = (conta, dono) => ({ programa: SISTEMA, contas: [[conta, 1, 0], ['SysvarRecentB1ockHashes11111111111111111111', 0, 0], [dono, 0, 1]], dados: u32(4) });

async function contas(mint, prog, dono, recompra, par = WSOL, parProg = TOKEN) {
  const curva = await enderecoCurva(mint);
  return [[await pda(['global'], PUMP), 0], [mint, 0], [par, 0], [prog, 0], [parProg, 0], [curva, 1], [await ata(curva, mint, prog), 1], [await ata(curva, par, parProg), 1], [dono, 1, 1], [await ata(dono, mint, prog), 1], [await ata(dono, par, parProg), 1],
    [await pda(['user_volume_accumulator', de58(dono)], PUMP), 1], [TAXAS, 0], [par === WSOL ? recompra : await ata(recompra, par, parProg), 1], [SISTEMA, 0], [await pda(['__event_authority'], PUMP), 0], [PUMP, 0]];
}
// Moeda de cashback: a pump recusa a v3 nela (erro 6094, CashbackCoinNotSupported) e manda usar a v2, que leva as contas todas. Vale para par em SOL e para os outros.
const DISC2 = { compra: 'c2ab1c46684d5b2f', venda: '5df6823ce7e940b2' };
export const PROG_TAXAS = 'pfeeUxB6jkeY1Hxd7CsFCAjcbHA9rWtchMGdZ6VojVZ';
export const RECEBE = ["2aSWZ3QXsNLVVBr1UB1HxSw7sqMRR2pv2qa5ohsTi5Gp", "DrcDxWxLi3i7Yd7cTyCyd44DE7pwS9BvFxSsPx1c7XTv", "EAN7utdjyxhKVaqA69DRyxW5ffBhnidRZfifmfhwUgPm", "Fso3Ggq2Um1pQT6Uzq8wDicgRh62vANYZUT8uqJd2fXh", "BWNNnhN6id5j71h5wfkzmXjnV2fgF9zA61FqGJJjnakw", "Eh7hTLi6iMbT55jAEYVgtN5QaSb6z9Ytzwxs2LGG5qg4", "3Mqk6qHEj7r3TFNFYjCP85a5venbp2mefYQTSKVVchBC", "A3cm36KqisUXVTSRCK6VQ7kvXLene4gsbQedhcd5MujQ"]; export const RECEBE_MAYHEM = ["GesfTA3X2arioaHp8bbKdjG9vJtskViWACZoYvxp4twS", "4budycTjhs9fD6xw62VBducVTNgMgJJ5BgtKq7mAZwn6", "8SBKzEQU4nLSzcwF4a74F2iaUDQyTfjGndn6qUWBnrpR", "4UQeTP1T39KZ9Sfxzo3WR5skgsaP6NZa87BAkuazLEKH", "8sNeir4QsLsJdYpc9RZacohhK1Y5FLU3nC5LXgYB4aa6", "Fh9HmeLNUMVCvejxCtCL2DbYaRyBFVJ5xrWkLnMH6fdk", "463MEnMeGyJekNZFQSTUABBEbLnvMTALbT6ZmsxAbAdq", "6AUH3WEHucYZyC61hqpqYUWVto5qA5hjHuNQ32GNnNxA"]; // quem recebe a taxa: a pump trocou os oito em 25/11/2026. testes/cashback.mjs compara com a conta Global na rede
export const recebedor = (mayhem) => { const L = mayhem ? RECEBE_MAYHEM : RECEBE; return L[Math.floor(Math.random() * L.length)]; };
async function contas2(lado, { mint, prog, dono, recompra, criador, mayhem, par = WSOL, parProg = TOKEN }) {
  const curva = await enderecoCurva(mint); const taxa = recebedor(mayhem); const cofre = await pda(['creator-vault', de58(criador)], PUMP); const volume = await pda(['user_volume_accumulator', de58(dono)], PUMP); const doPar = (x) => ata(x, par, parProg);
  return [[await pda(['global'], PUMP), 0], [mint, 0], [par, 0], [prog, 0], [parProg, 0], [ATA, 0], [taxa, 1], [await doPar(taxa), 1], [recompra, 1], [await doPar(recompra), 1], [curva, 1], [await ata(curva, mint, prog), 1], [await doPar(curva), 1], [dono, 1, 1], [await ata(dono, mint, prog), 1], [await doPar(dono), 1], [cofre, 1], [await doPar(cofre), 1], [await pda(['sharing-config', de58(mint)], PROG_TAXAS), 0],
    ...(lado === 'compra' ? [[await pda(['global_volume_accumulator'], PUMP), 0]] : []), [volume, 1], [await doPar(volume), 1], [TAXAS, 0], [PROG_TAXAS, 0], [SISTEMA, 0], [await pda(['__event_authority'], PUMP), 0], [PUMP, 0]];
}
// O que nao e da pessoa nem da moeda: a pump confere cada uma destas contas, entao podem ir por tabela.
async function daPump({ prog, recompra, par = WSOL, parProg = TOKEN }) { const doPar = (x) => ata(x, par, parProg); const R = [...RECEBE, ...RECEBE_MAYHEM]; return [prog, par, parProg, TAXAS, PROG_TAXAS, recompra, await doPar(recompra), ...R, ...(await Promise.all(R.map(doPar))), await pda(['global'], PUMP), await pda(['global_volume_accumulator'], PUMP), await pda(['__event_authority'], PUMP)]; }
const naPump = async (lado, x, a, b) => ({ programa: PUMP, ...(x.par && x.par !== WSOL && { soltas: await daPump(x) }), contas: x.cashback ? await contas2(lado, x) : await contas(x.mint, x.prog, x.dono, x.recompra, x.par, x.parProg), dados: Uint8Array.from([...hex((x.cashback ? DISC2 : DISC)[lado]), ...u64(a), ...u64(b)]) }); export const naCurvaPar = naPump;
export async function compra({ lamports, minimo, ...x }) {
  const { mint, prog, dono } = x;
  const conta = await ata(dono, mint, prog);
  return [{ programa: ATA, contas: [[dono, 1, 1], [conta, 1], [dono, 0], [mint, 0], [SISTEMA, 0], [prog, 0]], dados: Uint8Array.of(1) }, await naPump('compra', x, lamports, minimo)];
}
export async function vende({ tokens, minimo, fecha, ...x }) {
  const { mint, prog, dono } = x;
  const i = [await naPump('venda', x, tokens, minimo)];
  if (fecha) i.push({ programa: prog, contas: [[await ata(dono, mint, prog), 1], [dono, 1], [dono, 0, 1]], dados: Uint8Array.of(9) });
  return i;
}
export const DISC_POOL = { compra: hex('c2ab1c46684d5b2f'), venda: hex('5df6823ce7e940b2') };
export { TOKEN, TOKEN22 };
