// Dolar por milhao de tokens: entrada, saida, leitura do cache. Preco publico da Anthropic em dez/2026; escrever no cache custa 1,25x a entrada.
const PRECO = { 'claude-opus-5-6': [4, 20, 0.2], 'claude-sonnet-5-6': [2, 10, 0.1], 'claude-haiku-5-5': [0.1, 0.5, 0.01] };
const CARO = [5, 25, 0.5]; const BUSCA = 0.01; // modelo fora da tabela (o substituto numa recusa) conta pelo mais caro

export function custo(modelo, u = {}) {
  const [e, s, l] = PRECO[modelo] || CARO; const novo = u.input_tokens || 0; const grava = u.cache_creation_input_tokens || 0; const lido = u.cache_read_input_tokens || 0;
  const longo = modelo === 'claude-haiku-5-5' && novo + grava + lido > 100_000 ? 5 : 1; // o Haiku tem outra tabela acima de 100 mil
  return (longo * (novo * e + grava * e * 1.25 + lido * l + (u.output_tokens || 0) * s)) / 1e6 + (u.server_tool_use?.web_search_requests || 0) * BUSCA;
}
