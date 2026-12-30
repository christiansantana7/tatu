// O servidor escolhe a OG por pontos (movimento, donos, volume), nao por idade. Aqui a extensao confere o que ele nao garante: se ja existia moeda com o mesmo ticker ou o mesmo nome. So contas, nada de rede.
export const norma = (t) => { const x = String(t ?? '').normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase(); return x.replace(/[^\p{L}\p{N}]/gu, '') || x.trim(); };
const igual = (a, b) => !!norma(a) && norma(a) === norma(b);
// velha: ja existia uma com ticker E nome iguais. duvida: ja existia uma com um dos dois. limpa: nenhuma. sem: nao deu para saber, e quem nao sabe nao chama de OG.
export function comparaIdade(eu, outras) {
  const L = outras.filter((x) => x.mint !== eu.mint).map((x) => ({ ...x, t: igual(x.simbolo, eu.simbolo), n: igual(x.nome, eu.nome) })).filter((x) => x.t || x.n);
  if (!eu.criado || !(norma(eu.simbolo) || norma(eu.nome))) return { estado: 'sem' }; const antes = L.filter((x) => x.criado > 0 && x.criado < eu.criado).sort((a, b) => a.criado - b.criado); const x = antes.find((y) => y.t && y.n) || antes[0];
  return x ? { estado: x.t && x.n ? 'velha' : 'duvida', outra: x, dif: eu.criado - x.criado, total: antes.length } : { estado: 'limpa' };
}
const quanto = (ms) => { for (const [n, u] of [[86400000, 'day'], [3600000, 'hour'], [60000, 'minute']]) if (ms >= n) { const v = Math.floor(ms / n); return `${v} ${u}${v > 1 ? 's' : ''}`; } return 'seconds'; };
export function fraseIdade(v) {
  if (!v) return 'Looking for older coins with the same ticker or name…'; if (v.demais) return 'Too many coins with this ticker or name to be sure it is the first'; if (v.estado === 'sem') return 'Could not check for older coins with the same ticker or name'; const s = (v.outra?.simbolo || v.outra?.nome || '').trim();
  if (v.estado === 'velha') return `Not the OG: another ${s} was created ${quanto(v.dif)} before`; if (v.estado === 'duvida') return `Maybe not the OG: ${s} has the same ${v.outra.t ? 'ticker' : 'name'} and was created ${quanto(v.dif)} before`; return '';
}
const NIVEL = { velha: 'bad', duvida: 'warn', sem: 'warn' };
// O selo do painel. So mexe em quem o servidor chamou de OG: sem a busca, ou se ela achou alguma antes, o selo nao passa.
export function julga(o, v) {
  if (!o || o.nada || o.level !== 'ok' || v?.estado === 'limpa') return o; const x = v?.outra; const mais = v?.total > 1 ? [`${v.total} older coins share the ticker or the name.`] : [];
  return { ...o, level: v ? NIVEL[v.estado] : 'info', headline: fraseIdade(v), details: [...mais, `By points alone: ${o.headline}`, ...o.details], ...(x && { outra: { mint: x.mint, img: x.img || '', criado: x.criado, viva: null, falsa: false, donos: null, rot: 'The older one' } }) };
}
// A marca da lista e a moeda do post usam outro formato, com a mesma regra.
export const julgaMarca = (m, v) => (m?.nivel !== 'ok' || v?.estado === 'limpa' ? m : { ...m, nivel: v ? NIVEL[v.estado] : 'info', frase: fraseIdade(v) });
// Nas moedas de um post, quem a tela chamaria de OG: a que o servidor marcou, a lider com 2 pontos de folga e a que ele aponta como a verdadeira.
export function queSeDizemOg(R) { const S = new Set(); for (const r of Object.values(R)) { const N = r?.nasceram; if (N?.folga >= 2 && N.topo?.[0]) S.add(N.topo[0].mint); for (const z of [...(N?.topo || []), ...(r?.contratos || [])]) { if (z.og?.nivel === 'ok') S.add(z.mint); if (z.og?.nivel === 'bad' && z.og.outra) S.add(z.og.outra.mint); } } return S; }
export function julgaPosts(R, S, sabido) {
  const poe = (z) => { if (!z) return; const eraDela = z.og?.nivel === 'bad' ? z.og.outra : null; if (S.has(z.mint)) { const v = sabido(z.mint); z.naoOg = v?.estado !== 'limpa'; if (v?.estado === 'velha') z.og = { ...z.og, nivel: 'bad', frase: fraseIdade(v), outra: eraDela }; else if (z.og) z.og = julgaMarca(z.og, v); } if (eraDela) poe(eraDela); };
  for (const r of Object.values(R)) for (const z of [...(r?.nasceram?.topo || []), ...(r?.contratos || [])]) poe(z);
}
