// OG: a mais antiga entre as moedas com o mesmo ticker E o mesmo nome. Principal: a de maior valor de mercado entre elas. Pode ser a mesma. Os pontos do servidor nao decidem mais o selo. So contas, nada de rede.
export const norma = (t) => { const x = String(t ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase(); return x.replace(/[^\p{L}\p{N}]/gu, '') || x.trim(); };
export const irmas = (a, b) => !!norma(a.simbolo) && !!norma(a.nome) && norma(a.simbolo) === norma(b.simbolo) && norma(a.nome) === norma(b.nome) && a.rede === b.rede;
export const maisAntiga = (L) => L.reduce((a, x) => (x.criado > 0 && (!a || x.criado < a.criado) ? x : a), null);
// Valor de mercado se inventa com um mercado vazio. So disputa quem ainda esta na curva da pump ou tem liquidez de verdade.
export const LIQUIDEZ = 1000; export const deVerdade = (x) => x.valor > 0 && (x.curva || x.liquidez >= LIQUIDEZ);
export const maior = (L) => L.filter(deVerdade).reduce((a, x) => (!a || x.valor > a.valor ? x : a), null);
// g: { og, principal, total }. og ou principal null: a busca nao conseguiu afirmar. A propria moeda entra na conta, com a leitura mais nova dela.
export function situa(eu, g) {
  if (!g) return { sem: true, selo: '' }; const og = g.og && maisAntiga([g.og, eu]); const principal = g.principal && maior(g.principal.mint === eu.mint ? [{ ...eu, valor: eu.valor || g.principal.valor, liquidez: Math.max(eu.liquidez || 0, g.principal.liquidez || 0), curva: eu.curva || g.principal.curva }] : [g.principal, eu]); const so = g.total < 2 && !!g.og;
  const eOg = g.total > 1 && og?.mint === eu.mint; const eP = g.total > 1 && principal?.mint === eu.mint; return { so, eOg, eP, selo: [eOg && 'OG', eP && 'Principal'].filter(Boolean).join(' + '), sem: !so && !og && !eP, og, principal, total: g.total, dif: og && eu.criado ? eu.criado - og.criado : 0 };
}
const quanto = (ms) => { for (const [n, u] of [[86400000, 'day'], [3600000, 'hour'], [60000, 'minute']]) if (ms >= n) { const v = Math.floor(ms / n); return `${v} ${u}${v > 1 ? 's' : ''}`; } return 'seconds'; };
export function fraseSelo(v) {
  if (!v) return 'Looking for coins with the same ticker and name…'; if (v.so) return 'The only coin with this ticker and name'; if (v.sem) return 'Could not check the coins with the same ticker and name'; const f = [v.eOg && 'OG: the oldest', v.eP && 'Principal: the highest market cap'].filter(Boolean).join('. ');
  return f ? `${f} with this ticker and name` : `Not the OG: another with this ticker and name was created ${quanto(v.dif)} before`;
}
export const nivelDe = (v) => (!v || v.so ? 'info' : v.selo ? 'ok' : v.sem ? 'warn' : 'bad');
// O painel. Os pontos continuam nos detalhes. A outra moeda e a OG, ou a Principal quando esta ja e a OG.
export function julga(o, v, mint) {
  const b = o && !o.nada ? o : v ? { espera: !o, details: [], partial: false, pontos: null, de: 6, tem: [], mint, img: '', criado: null, donos: null, gente: null, dex: null, iguais: null, comparar: null } : null; if (!b) return o;
  const x = v && !v.so && (v.og && !v.eOg ? [v.og, 'The OG'] : v.principal && !v.eP ? [v.principal, 'Principal'] : null);
  return { ...b, selo: v?.selo || '', so: !!v?.so, olhando: !v, level: nivelDe(v), headline: fraseSelo(v), criado: b.criado ?? v?.criado ?? null, details: b.headline ? [`Other points: ${b.headline}`, ...b.details] : b.details, outra: x ? { mint: x[0].mint, img: x[0].img || '', criado: x[0].criado || null, viva: null, falsa: false, donos: null, rot: x[1] } : null };
}
// A marca da lista e a moeda do post usam outro formato, com a mesma regra.
export const julgaMarca = (m, v) => ({ pontos: null, de: 6, ...m, selo: v?.selo || '', so: !!v?.so, nivel: nivelDe(v), frase: fraseSelo(v) });
const doPost = (R) => Object.values(R).flatMap((r) => [...(r?.nasceram?.topo || []), ...(r?.contratos || [])]).flatMap((z) => [z, z.og?.nivel === 'bad' ? z.og.outra : null]).filter(Boolean);
export const moedasDoPost = (R) => new Set(doPost(R).map((z) => z.mint));
export function julgaPosts(R, sabido) { for (const z of doPost(R)) { const v = sabido(z.mint); z.selo = v?.selo || ''; const outra = z.og?.nivel === 'bad' ? z.og.outra : null; z.og = { ...julgaMarca(z.og, v), outra }; } }
