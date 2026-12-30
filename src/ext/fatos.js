// Cada dado da moeda que pode aparecer no topo do painel e no cartao da lista: rotulo curto, texto, cor e a explicacao de quem para o mouse.
import { curto, num, sinal, tempo } from './pecas.js';
const COR = { ok: 'bom', warn: 'ama', bad: 'mau' }; const LENDO = '…'; const TAXA = { creator: 'Dev', wallets: 'Other', holders: 'Holders', cashback: 'Traders', foreign: 'Not pump', github: 'GitHub' };
// Estes vem da ferramenta da OG, que demora alguns segundos.
export const DA_OG = ['og', 'donos', 'gente', 'idade', 'dex', 'iguais'];
export const dolar = (v) => `${v < 0 ? '−' : ''}$${Math.abs(v) >= 1000 ? curto(Math.abs(v)) : num(Math.abs(v), 2)}`;
export function fato(id, d, i = 0) {
  const o = d.og; const g = d.grandes; const c = d.cfg; const k = d.contas?.[i]; const semOg = !o ? LENDO : '?'; const da = (v, f) => (o && !o.nada && v !== null && v !== undefined ? f(v) : semOg);
  switch (id) {
    case 'og': return { rot: 'OG', t: !o ? LENDO : o.nada ? '?' : o.level === 'bad' ? 'Not OG' : o.pontos !== null ? `${o.pontos} of ${o.de}` : o.partial ? LENDO : o.level === 'ok' ? 'It\'s OG' : 'Unsure', cl: COR[o?.level], dica: !o ? 'Comparing picture, name and post with the others' : o.nada ? 'Could not check right now' : [o.headline, ...o.details].join('\n') };
    case 'taxa': { if (d.geral) return { rot: 'Launched on', t: d.nasceu || d.onde || '?', dica: d.nasceu ? `Launched on ${d.nasceu}. Outside pump there is no fee that can go to a GitHub.` : 'No known launcher: it was put straight on a market.' }; const h = d.historia; return { rot: 'Fee', t: !h?.fim ? LENDO : !h.texto ? '?' : h.nivel === 'bad' ? 'Careful' : TAXA[h.tipo] || '?', cl: h?.nivel === 'bad' ? 'mau' : h?.nivel === 'ok' ? 'bom' : h?.nivel === 'warn' ? 'ama' : '', dica: h?.texto || (h?.fim ? 'Could not read where the fee goes' : 'Checking where the fee goes') }; }
    case 'dev': { const j = g?.junto; return { rot: j?.n ? 'Dev + bundle' : 'Dev holds', t: !g ? (d.erro ? '?' : LENDO) : g.dev === null ? '?' : `${num(g.dev, 1)}%`, cl: g?.dev >= c.dev_mau ? 'mau' : '', dica: g?.dev === null ? 'Deployer not found' : j?.n ? `The deployer holds ${g.soDev === null ? '?' : num(g.soDev, 1)}%.\n${j.n} ${j.n === 1 ? 'wallet bought' : 'wallets bought'} in the same block as the launch, and ${j.tem === 0 ? 'none holds anything anymore' : `${j.tem === j.n ? (j.n === 1 ? 'still holds' : 'all still hold') : `${j.tem} still ${j.tem === 1 ? 'holds' : 'hold'}`} ${num(j.pct, 1)}%`}.\nCould be the dev with other wallets, or a bot.` : 'Share of all coins held by the deployer. Nobody bought in the same block as the launch.' }; }
    case 'maiores': return { rot: g?.n === 1 ? 'Top holder' : `Top ${g?.n || c.maiores_n}`, t: !g ? (d.erro ? '?' : LENDO) : `${num(g.top, 1)}%`, cl: g?.top >= c.maiores_mau ? 'mau' : '', dica: 'Share of all coins held by the top holders, without the market and the dev' };
    case 'donos': return { rot: 'Holders', t: da(o?.donos, curto), dica: 'How many wallets hold the coin' };
    case 'gente': return { rot: 'Last 5 min', t: da(o?.gente, curto), dica: 'People who traded in the last 5 minutes, as of the last OG check' };
    case 'valor': return { rot: 'Mkt cap', t: d.valorSol && d.usd ? dolar(d.valorSol * d.usd) : LENDO, dica: d.valorSol ? `Market cap: ${num(d.valorSol, 1)} SOL` : '' };
    case 'idade': return { rot: 'Age', t: da(o?.criado, (v) => tempo(Date.now() - v)), dica: 'Time since the coin launched' };
    case 'curva': return { rot: 'Curve', t: d.curva === null || d.curva === undefined ? (d.onde === 'pool' || d.geral ? 'Migrated' : '?') : `${num(d.curva, 0)}%`, dica: d.geral ? 'How full the launcher curve is' : 'How full the pump curve is. At 100% it moves to PumpSwap' };
    case 'sol': return { rot: 'In market', t: d.solReal === undefined ? LENDO : `${num(d.solReal, d.solReal < 100 ? 1 : 0)}`, dica: 'SOL in the market to pay people who sell' };
    case 'dex': return { rot: 'Dex', t: da(o?.dex, (v) => (v ? 'Paid' : 'No')), cl: o?.dex ? 'bom' : '', dica: 'Whether the Dexscreener profile was paid' };
    case 'iguais': return { rot: 'Copies', t: da(o?.iguais, curto), dica: 'Other coins with the same picture and name' };
    case 'volta': return { rot: 'Round trip', t: k?.volta === undefined ? (k ? 'Ends it' : LENDO) : `${sinal(k.volta, 1)}%`, dica: k ? `What you lose if you go in with ${num(k.sol)} SOL and sell right away` : '' };
    case 'empata': return { rot: 'Break-even', t: !k ? LENDO : k.empata === null || k.empata === undefined ? '?' : `+${num(k.empata, 2)}`, dica: k ? `SOL other people have to put in after your ${num(k.sol)} SOL buy for you to get out even` : '' };
    default: return { rot: id, t: '?' };
  }
}
