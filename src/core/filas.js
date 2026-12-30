const dorme = (ms) => new Promise((z) => setTimeout(z, ms));
// Filas de leitura de contas. Tudo que chega na mesma janela vai num pedido so, ate 100 contas, seja de quem for. A da ordem espera 15 ms; a de fundo, ate 200 ms, e aceita o que outra pessoa leu ha pouco.
// vivo: contas que a rede avisa sozinha. O que ele garante nao vai a rede.
export function criaContas({ rpc, fundo }, vivo = null) {
  const lidas = new Map(); setInterval(() => { const t = Date.now() - 3000; for (const [k, v] of lidas) if (v.em < t) lidas.delete(k); }, 5000).unref?.(); let pedidos = 0; let chamadas = 0; let daMemoria = 0;
  const fila = (janela, idade, chama, calma = false) => { let lote = null; return async (E) => {
    if (vivo) { vivo.olha(E, { ja: true, calma }); await vivo.assenta(E); } const agora = Date.now(); const bom = (e) => { const z = vivo?.tem(e); if (z) { daMemoria += 1; return z; } const x = lidas.get(e); return x && agora - x.em < idade ? x : null; }; const falta = E.filter((e) => !bom(e)); const achou = new Map(E.map((e) => [e, bom(e)]).filter((x) => x[1])); pedidos += 1;
    if (falta.length) { if (!lote || new Set([...lote.quem, ...falta]).size > 100) { const l = { quem: new Set() }; l.p = dorme(janela).then(async () => { if (lote === l) lote = null; const q = [...l.quem]; chamadas += 1; const r = await chama('getMultipleAccounts', [q, { encoding: 'base64', commitment: 'processed' }]); const em = Date.now(); return new Map(q.map((e, i) => { const x = { a: r.value[i], slot: r.context.slot, em }; const v = lidas.get(e); if (!v || v.slot <= x.slot) lidas.set(e, x); return [e, x]; })); }); l.p.catch(() => {}); lote = l; } const l = lote; for (const e of falta) l.quem.add(e); const m = await l.p; for (const e of falta) achou.set(e, m.get(e)); }
    const v = E.map((e) => achou.get(e)); return { slot: Math.min(...v.map((x) => x.slot)), contas: v.map((x) => x.a) }; }; };
  return { ja: fila(15, 250, rpc), calmas: fila(200, 600, fundo, true), conta: () => { const r = { pedidos, chamadas, daMemoria }; pedidos = 0; chamadas = 0; daMemoria = 0; return r; } };
}
