// As contas ficam no banco do mesmo projeto. Aqui so se chama as funcoes ia_* da migracao.
export function criaBanco({ url, chave, busca = fetch }) {
  const chama = async (nome, corpo) => { const r = await busca(`${url}/rest/v1/rpc/${nome}`, { method: 'POST', headers: { apikey: chave, 'content-type': 'application/json', ...(chave.startsWith('eyJ') && { authorization: `Bearer ${chave}` }) }, body: JSON.stringify(corpo), signal: AbortSignal.timeout(10_000) }); const t = await r.text(); if (!r.ok) throw new Error(`banco ${nome}: ${r.status} ${t.slice(0, 200)}`); return t ? JSON.parse(t) : null; };
  return {
    quem: (codigo) => chama('ia_quem', { p_codigo: codigo }), guardada: (k) => chama('ia_guardada', { p_chave: k }), guarda: (k, dados) => chama('ia_guarda', { p_chave: k, p_dados: dados }),
    reserva: (pessoa, valor) => chama('ia_reserva', { p_pessoa: pessoa, p_valor: valor }), soma: (id, pessoa, usd) => chama('ia_soma', { p_id: id, p_pessoa: pessoa, p_usd: usd }), solta: (id) => chama('ia_solta', { p_id: id }),
  };
}
