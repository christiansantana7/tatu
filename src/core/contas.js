// O que a pessoa precisa saber antes do clique. Tudo sai da formula do mercado, com o saldo lido agora.
const S = 1e9; const vale = (k, t) => (k && t > 0n ? Number(k.venda(k.maximo(t))) / S : 0); export const cru = (tokens) => BigInt(Math.max(0, Math.floor(tokens * 1e6)));
// Quanto sobra para "meus" se outra pessoa vender "deles" antes.
// Quanto viram 0,1 SOL comprados agora se alguem vender `deles` logo depois.
export const seVender = (k, deles) => { const l = 100000000n; const t = k.compra(l); const d = k.aposCompra(l); return d && t > 0n ? sobra(d, t, deles) : null; };
export const sobra = (k, meus, deles) => vale(k.aposVenda(k.maximo(cru(deles))), meus);
// Quantos SOL de outras pessoas precisam entrar depois da minha compra para eu sair no zero a zero, ja com os custos.
export function empata(k, meus, pago, custo) { const da = (y) => { const d = k.aposCompra(BigInt(Math.round(y * S))); return d ? vale(d, meus) - custo >= pago : null; }; let a = 0; let b = 0.05; if (vale(k, meus) - custo >= pago) return 0; for (;;) { const r = da(b); if (r) break; if (r === null || b > 5000) return null; a = b; b *= 2; } for (let i = 0; i < 18; i += 1) { const m = (a + b) / 2; if (da(m)) b = m; else a = m; } return b; }
export function contaCompra(k, sol, custo, g) {
  const l = BigInt(Math.round(sol * S)); const t = k.compra(l); const d = k.aposCompra(l); if (!d || t <= 0n) return { sol, sai: true }; const pago = sol + custo; const volta = vale(d, t) - custo; const r = { sol, volta: (volta / pago - 1) * 100, empata: empata(d, t, pago, custo) };
  if (g) { if (g.dev) r.dev = sobra(d, t, g.dev.tokens); r.top = sobra(d, t, g.top.reduce((a, x) => a + x.tokens, 0)); } return r;
}
export function contaPosicao(k, meus, g) { return g ? { dev: g.dev ? sobra(k, meus, g.dev.tokens) : undefined, top: sobra(k, meus, g.top.reduce((a, x) => a + x.tokens, 0)) } : null; }
