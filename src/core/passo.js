const ESCADA = Array.from({ length: 12 }, (_, i) => [1, 2, 5].map((m) => Number(`${m}e${i - 6}`))).flat();
// Um passo do mais e do menos. Em SOL anda em 1, 2, 5, 10; no resto, pelo passo da opcao.
export function passo(c, v, d) { const cabe = (x) => Math.min(c.max, Math.max(c.min, Number(x.toFixed(9)))); if (!Number.isFinite(v)) return c.padrao; if (c.passo || c.un !== 'SOL') return cabe(v + d * (c.passo || (c.un === 'ms' ? 100 : 1))); const x = d > 0 ? ESCADA.find((y) => y > v * 1.0001) : ESCADA.findLast((y) => y < v * 0.9999); return cabe(x ?? (d > 0 ? c.max : 0)); }
