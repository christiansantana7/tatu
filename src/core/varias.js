// Varias carteiras marcadas no Axiom: uma ordem para cada, com a regra dele. So contas, sem pagina e sem rede.
// Compra em SOL ou USD: o valor do botao e o TOTAL. Cada carteira leva a sua parte, com a variacao que a pessoa escolheu la, e a soma fecha no lamport.
export function divide(total, n, variacao = 10, sorte = Math.random) {
  if (!Number.isSafeInteger(total) || total <= 0 || !(n >= 1)) return []; const v = Math.max(0, Math.min(100, Number(variacao) || 0)) / 100; const min = Math.floor((total / n) * (1 - v)); const max = Math.ceil((total / n) * (1 + v)); const L = []; let falta = total;
  for (let i = 0; i < n; i += 1) { const restam = n - i - 1; const de = Math.max(min, falta - restam * max); const ate = Math.min(max, falta - restam * min); const x = Math.min(ate, Math.floor(de + sorte() * (ate - de + 1))); L.push(x); falta -= x; } return L;
}
// Venda em SOL ou USD: quanto sai de cada uma. 'fullstack', o padrao do Axiom, esvazia na ordem em que estao marcadas; o outro modo reparte pelo que cada uma tem.
export function reparteVenda(saldos, quer, modo = 'fullstack') {
  const T = saldos.reduce((a, b) => a + b, 0n); if (quer <= 0n || T <= 0n) return saldos.map(() => 0n); if (quer >= T) return [...saldos]; let falta = quer;
  if (modo === 'fullstack') return saldos.map((s) => { const x = s < falta ? s : falta; falta -= x; return x; });
  const L = saldos.map((s) => (quer * s) / T); falta -= L.reduce((a, b) => a + b, 0n); const R = saldos.map((s, i) => [i, (quer * s) % T]).sort((a, b) => (a[1] === b[1] ? 0 : a[1] > b[1] ? -1 : 1)); for (const [i] of R) { if (falta <= 0n) break; if (L[i] < saldos[i]) { L[i] += 1n; falta -= 1n; } } return L;
}
// O que as carteiras juntas puseram e tiraram de uma moeda.
export const somaBolsos = (L) => L.reduce((a, b) => ({ ...a, gasto: a.gasto + b.gasto, recebido: a.recebido + b.recebido, aluguel: (a.aluguel || 0) + (b.aluguel || 0), n: (a.n || 0) + (b.n || 0), desde: Math.min(a.desde || Infinity, b.desde || Infinity) || null, tokens: String(BigInt(a.tokens || 0) + BigInt(b.tokens || 0)), parcial: !!(a.parcial || b.parcial) }));
// Venda em %: com a variacao de venda ligada no Axiom (o padrao e zero), cada carteira vende um pouco mais ou menos. Vender 100% e sempre 100%.
export function parteCom(parte, variacao, sorte = Math.random) { const v = Math.max(0, Math.min(100, Number(variacao) || 0)) / 100; return !v || !(parte > 0) || parte >= 100 ? parte : Math.min(100, parte * Math.max(0.01, 1 + v * (2 * sorte() - 1))); }
