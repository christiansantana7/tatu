// O que um servidor invadido tentaria: mandar o dinheiro para outra conta, mentir o que ha numa tabela, baixar o minimo. Nada disso pode virar ordem.
import { montaOrdem } from '../src/core/ordem.js'; import { PADRAO } from '../src/core/config.js'; import { cria } from '../src/core/cofre.js'; import { ata, PROG_TAXAS, PUMP, RECOMPRA, TAXAS, TOKEN, TOKEN22, WSOL } from '../src/core/pump.js'; import { AMM, enderecoPool } from '../src/core/mercado.js'; import { para58, pda, u64 } from '../src/core/tx.js';
let r = 0; const t = (n, ok, d = '') => { if (!ok) r += 1; console.log(ok ? '  ok     ' : '  FALHOU ', n, d); };
const novo = async () => (await cria()).endereco; const [dono, mint, par, ladrao, tabela, livro, hash, criador] = await Promise.all(Array.from({ length: 8 }, novo));
const JUP = 'JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4'; const MET = 'cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG'; const b64 = (...p) => btoa(String.fromCharCode(...p.flatMap((x) => [...x])));
const w = await ata(dono, WSOL, TOKEN); const minha = await ata(dono, mint, TOKEN); const doPar = await ata(dono, par, TOKEN22); const SOL = 1000000000n;
const cfg = { ...PADRAO, envio_gorjeta: 'todos', astralane_ligado: false, flashblock_ligado: false };
// As contas escritas por extenso na mensagem, e as que foram por tabela.
const escritas = (m) => Array.from({ length: m[4] }, (_, i) => para58(m.slice(5 + i * 32, 37 + i * 32)));
const tenta = async (o) => { try { const x = await montaOrdem(cfg, { dono, blockhash: hash, ...o }); return { escritas: escritas(x.ordens[0].msg), bytes: x.ordens[0].msg.length + 65 }; } catch (e) { return { erro: e.message }; } };
const recusa = async (n, o, re) => { const x = await tenta(o); t(n, re.test(x.erro || ''), x.erro || 'montou'); };

// ---- Compra em qualquer mercado: a tabela diz que as contas da pessoa estao nela
const sinal = (e) => [e, 1, e === dono ? 1 : 0]; const direta = [ladrao, ladrao, w, minha, ladrao, ladrao, mint, WSOL, dono, TOKEN, TOKEN, MET, ladrao, MET].map(sinal);
const geral = { tipo: 'geral', mint, prog: TOKEN, tokens: 0n, compra: () => 1000n }; const compraGeral = (lista) => ({ lado: 'compra', sol: 1, mercado: geral, troca: { sai: '1000', saltos: 1, preparo: [], troca: { programa: MET, contas: direta, dados: '' }, tabelas: [{ endereco: tabela, lista }] } });
let x = await tenta(compraGeral([w, minha, ladrao])); t('tabela mentirosa: as contas da pessoa vão por extenso', !!x.escritas?.includes(w) && x.escritas.includes(minha), x.erro); t('conta que já era do servidor continua indo por tabela', !!x.escritas && !x.escritas.includes(ladrao));
x = await tenta(compraGeral([mint, WSOL])); t('a moeda ainda cabe na tabela: o programa ATA confere', !!x.escritas && !x.escritas.includes(mint) && !x.escritas.includes(WSOL), x.erro);

const contasVenda = [ladrao, ladrao, minha, w, ladrao, ladrao, mint, WSOL, dono, TOKEN, TOKEN, MET, ladrao, MET].map(sinal);
x = await tenta({ lado: 'venda', tokens: 100n, mercado: { ...geral, tokens: 200n, venda: () => 1000n }, troca: { sai: '1000', saltos: 1, preparo: [], troca: { programa: MET, contas: contasVenda, dados: '' }, tabelas: [{ endereco: tabela, lista: [w, minha, ladrao] }] } }); t('venda de uma parte: a conta de onde saem os tokens vai por extenso', !!x.escritas?.includes(minha) && x.escritas.includes(w), x.erro);

// ---- Par de fora da pump
const base = { tipo: 'fora', mint, prog: TOKEN, fora: par, tokens: 200n, compra: () => 1000n, venda: () => SOL, compraPar: (p) => p * 2n, vendaPar: () => 50n, passo: { par, parProg: TOKEN22, tipo: 'curva' } };
const forma = (disc, c) => ({ disc, c }); const ROTA = [229, 23, 203, 151, 122, 227, 173, 42]; const COM_LIVRO = [150, 86, 71, 116, 167, 93, 14, 104]; const PARTILHADA = [230, 121, 143, 80, 119, 159, 106, 170]; const DISC_LIVRO = [228, 85, 185, 112, 78, 79, 77, 2]; const u16 = (v) => [v & 255, v >> 8];
const ix = ({ disc, c }, { entra, cota, folga = 0, taxa = 0 }) => ({ programa: JUP, contas: c.map((e) => [e, e === JUP ? 0 : 1, e === dono ? 1 : 0]), dados: b64(disc, [0, 0, 0, 0], ...(entra === undefined ? [] : [u64(entra)]), u64(cota), u16(folga), [taxa]) });
const compra = ({ sai = w, chega = doPar, outra = JUP, moeda = par, recebe = JUP, entra = SOL, cota = 500n, minimo = '500', taxa } = {}) => ({ lado: 'compra', sol: 1, mercado: base, troca: { minimo, troca: ix(forma(ROTA, [TOKEN, dono, sai, chega, outra, moeda, recebe, JUP, JUP]), { entra, cota, taxa }) } });
x = await tenta(compra()); t('compra certa monta', !x.erro, x.erro);
await recusa('compra: destino de outro', compra({ chega: ladrao }), /destination/); await recusa('compra: segundo destino de outro', compra({ outra: ladrao }), /destination/); await recusa('compra: outra moeda', compra({ moeda: ladrao }), /token/); await recusa('compra: valor maior', compra({ entra: SOL * 2n }), /amount/);
await recusa('compra: mínimo da troca menor que o dito', compra({ cota: 1n }), /minimum/); await recusa('compra: mínimo dito baixo demais', compra({ cota: 1n, minimo: '1' }), /price moved/); await recusa('compra: com comissão', compra({ recebe: ladrao, taxa: 50 }), /fee/);

const venda = ({ sai = doPar, chega = w, outra = JUP, moeda = WSOL, recebe = JUP, noLivro = livro, contaLivro = doPar, cota = SOL, folga = 2500, taxa, dito = String(SOL), partilhada, mercado = base, tabelas, assina } = {}) => {
  const c = partilhada ? [TOKEN, ladrao, dono, sai, ladrao, ladrao, chega, par, moeda, recebe, TOKEN22, noLivro, JUP, JUP] : [TOKEN, dono, sai, chega, outra, moeda, recebe, noLivro, JUP, JUP]; const troca = ix(forma(partilhada ? PARTILHADA : COM_LIVRO, c), { cota, folga, taxa }); if (assina) troca.contas.push([assina, 1, 1]);
  return { lado: 'venda', tokens: 100n, mercado, troca: { sai: dito, tabelas, livro: { programa: JUP, contas: [[livro, 1, 0], [contaLivro, 0, 0]], dados: b64(DISC_LIVRO) }, troca } }; };
x = await tenta(venda()); t('venda certa monta', !x.erro, x.erro); x = await tenta(venda({ partilhada: true })); t('venda certa, no outro formato da Jupiter', !x.erro, x.erro);
for (const partilhada of [false, true]) { const q = partilhada ? ' (outro formato)' : ''; await recusa(`venda: SOL para outro${q}`, venda({ partilhada, chega: ladrao }), /destination/); await recusa(`venda: chega em outra moeda${q}`, venda({ partilhada, moeda: ladrao }), /token/); await recusa(`venda: sai de outra conta${q}`, venda({ partilhada, sai: ladrao }), /source/); await recusa(`venda: outro livro${q}`, venda({ partilhada, noLivro: ladrao }), /ledger/); await recusa(`venda: comissão${q}`, venda({ partilhada, recebe: ladrao, taxa: 50 }), /fee/); await recusa(`venda: mínimo quase zero${q}`, venda({ partilhada, cota: 1n }), /minimum/); await recusa(`venda: folga maior que a da pessoa${q}`, venda({ partilhada, folga: 9900 }), /minimum/); }
await recusa('venda: segundo destino de outro', venda({ outra: ladrao }), /destination/); await recusa('venda: livro de outra conta', venda({ contaLivro: ladrao }), /ledger/); await recusa('venda: preço dito baixo demais', venda({ dito: '1', cota: 1n }), /price moved/); await recusa('venda: outro assina', venda({ assina: ladrao }), /signer/);

// Tabela mentirosa tambem aqui, na curva, no pool e no pool de cashback. A pump pede a conta da moeda da pessoa, e ela so aparece nessa instrucao.
// As fixas da pump estao na tabela, como numa de verdade: sem elas a ordem de cashback nao cabe na rede.
const fixas = [TOKEN, TOKEN22, par, PROG_TAXAS, TAXAS, ...RECOMPRA, ...(await Promise.all([PUMP, AMM].flatMap((p) => ['global', '__event_authority', 'global_volume_accumulator'].map((x) => pda([x], p)))))];
for (const [n, passo] of [['curva', {}], ['curva de cashback', { cashback: true, criador }], ['pool', { tipo: 'pool' }], ['pool de cashback', { tipo: 'pool', cashback: true, criador }]]) {
  const mercado = { ...base, passo: { ...base.passo, ...passo } }; const pool = await enderecoPool(mint, par); const lista = [w, minha, doPar, mint, pool, dono, ...fixas]; x = await tenta(venda({ mercado, tabelas: [{ endereco: tabela, lista }] })); const no = [w, minha, doPar, mint, dono, ...(passo.tipo === 'pool' ? [pool, AMM] : [])]; t(`${n}: nada da pessoa nem da moeda vai por tabela`, !!x.escritas && no.every((e) => x.escritas.includes(e)), x.erro); }
console.log(r ? `${r} FALHARAM` : 'TUDO OK'); process.exit(r ? 1 : 0);
