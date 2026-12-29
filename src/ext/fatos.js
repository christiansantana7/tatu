// Cada dado da moeda que pode aparecer no topo do painel e no cartao da lista: rotulo curto, texto, cor e a explicacao de quem para o mouse.
import { curto, num, sinal, tempo } from './pecas.js';
const COR = { ok: 'bom', warn: 'ama', bad: 'mau' }; const LENDO = '…'; const TAXA = { creator: 'Dev', wallets: 'Outra', holders: 'Donos', cashback: 'Volta', foreign: 'Fora', github: 'GitHub' };
// Estes vem da ferramenta da OG, que demora alguns segundos.
export const DA_OG = ['og', 'donos', 'gente', 'idade', 'dex', 'iguais'];
export const dolar = (v) => `${v < 0 ? '−' : ''}$${Math.abs(v) >= 1000 ? curto(Math.abs(v)) : num(Math.abs(v), 2)}`;
export function fato(id, d, i = 0) {
  const o = d.og; const g = d.grandes; const c = d.cfg; const k = d.contas?.[i]; const semOg = !o ? LENDO : '?'; const da = (v, f) => (o && !o.nada && v !== null && v !== undefined ? f(v) : semOg);
  switch (id) {
    case 'og': return { rot: 'OG', t: !o ? LENDO : o.nada ? '?' : o.level === 'bad' ? 'Não é' : o.pontos !== null ? `${o.pontos} de ${o.de}` : o.partial ? LENDO : o.level === 'ok' ? 'É ela' : 'Dúvida', cl: COR[o?.level], dica: !o ? 'Comparando foto, nome e post com as outras' : o.nada ? 'Não consegui conferir agora' : [o.headline, ...o.details].join('\n') };
    case 'taxa': { if (d.geral) return { rot: 'Nasceu em', t: d.nasceu || d.onde || '?', dica: d.nasceu ? `Lançada na ${d.nasceu}. Fora da pump não há taxa que vá para um GitHub.` : 'Sem lançador conhecido: foi posta direto num mercado.' }; const h = d.historia; return { rot: 'Taxa', t: !h?.fim ? LENDO : !h.texto ? '?' : h.nivel === 'bad' ? 'Cuidado' : TAXA[h.tipo] || '?', cl: h?.nivel === 'bad' ? 'mau' : h?.nivel === 'ok' ? 'bom' : h?.nivel === 'warn' ? 'ama' : '', dica: h?.texto || (h?.fim ? 'Não consegui ler para onde vai a taxa' : 'Conferindo para onde vai a taxa') }; }
    case 'dev': { const j = g?.junto; return { rot: j?.n ? 'Dev e junto' : 'Dev tem', t: !g ? (d.erro ? '?' : LENDO) : g.dev === null ? '?' : `${num(g.dev, 1)}%`, cl: g?.dev >= c.dev_mau ? 'mau' : '', dica: g?.dev === null ? 'Não achei quem lançou' : j?.n ? `Quem lançou tem ${g.soDev === null ? '?' : num(g.soDev, 1)}%.\n${j.n} ${j.n === 1 ? 'carteira comprou' : 'carteiras compraram'} no mesmo bloco da criação, e ${j.tem === 0 ? 'nenhuma tem mais nada' : `${j.tem === j.n ? (j.n === 1 ? 'ainda tem' : 'todas ainda têm') : `${j.tem} ainda ${j.tem === 1 ? 'tem' : 'têm'}`} ${num(j.pct, 1)}%`}.\nPode ser o próprio dev com outras carteiras, ou robô.` : 'Parte de todas as moedas que está com quem lançou. Ninguém comprou no mesmo bloco da criação.' }; }
    case 'maiores': return { rot: g?.n === 1 ? 'O maior' : `${g?.n || c.maiores_n} maiores`, t: !g ? (d.erro ? '?' : LENDO) : `${num(g.top, 1)}%`, cl: g?.top >= c.maiores_mau ? 'mau' : '', dica: 'Parte de todas as moedas que está com os maiores donos, sem o mercado e sem o dev' };
    case 'donos': return { rot: 'Donos', t: da(o?.donos, curto), dica: 'Quantas carteiras têm a moeda' };
    case 'gente': return { rot: 'Em 5 min', t: da(o?.gente, curto), dica: 'Pessoas que negociaram nos últimos 5 minutos, na última conferência da OG' };
    case 'valor': return { rot: 'Valor', t: d.valorSol && d.usd ? dolar(d.valorSol * d.usd) : LENDO, dica: d.valorSol ? `Valor de mercado: ${num(d.valorSol, 1)} SOL` : '' };
    case 'idade': return { rot: 'Idade', t: da(o?.criado, (v) => tempo(Date.now() - v)), dica: 'Tempo desde que a moeda nasceu' };
    case 'curva': return { rot: 'Curva', t: d.curva === null || d.curva === undefined ? (d.onde === 'pool' || d.geral ? 'Saiu' : '?') : `${num(d.curva, 0)}%`, dica: d.geral ? 'Quanto já encheu da curva do lançador' : 'Quanto já encheu da curva da pump. Em 100% ela vai para a PumpSwap' };
    case 'sol': return { rot: 'No mercado', t: d.solReal === undefined ? LENDO : `${num(d.solReal, d.solReal < 100 ? 1 : 0)}`, dica: 'SOL que existe no mercado para pagar quem vende' };
    case 'dex': return { rot: 'Dex', t: da(o?.dex, (v) => (v ? 'Paga' : 'Não')), cl: o?.dex ? 'bom' : '', dica: 'Se pagaram o perfil na Dexscreener' };
    case 'iguais': return { rot: 'Iguais', t: da(o?.iguais, curto), dica: 'Outras moedas com a mesma foto e nome' };
    case 'volta': return { rot: 'Ida e volta', t: k?.volta === undefined ? (k ? 'Acaba' : LENDO) : `${sinal(k.volta, 1)}%`, dica: k ? `Quanto você perde se entrar com ${num(k.sol)} e sair na hora` : '' };
    case 'empata': return { rot: 'Empata', t: !k ? LENDO : k.empata === null || k.empata === undefined ? '?' : `+${num(k.empata, 2)}`, dica: k ? `SOL de outras pessoas que precisam entrar depois de você, com ${num(k.sol)}, para sair sem prejuízo` : '' };
    default: return { rot: id, t: '?' };
  }
}
