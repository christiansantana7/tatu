// Fonte unica das configuracoes: a pagina de opcoes, o ajuste dentro do painel, a validacao e os perfis saem todos daqui.
// tipo: numero | lista | ordem | escolha | sim | texto | tecla | cor. Nada do que a pessoa ve nem do que a ordem faz fica fora desta lista.
// guarda: protege o dinheiro, entao so muda na pagina da extensao. O painel roda dentro do site e nao consegue mudar.
// comum: o grupo vale para todos os perfis, ate a pessoa separar.
import { SAI, taxaAceita } from './provado.js';
const n = (id, nome, padrao, min, max, un, ajuda, mais) => ({ id, nome, tipo: 'numero', padrao, min, max, un, ajuda, ...mais });
const sim = (id, nome, padrao, ajuda, mais) => ({ id, nome, tipo: 'sim', padrao, ajuda, ...mais });
const lista = (id, nome, padrao, min, max, un, ajuda, mais) => ({ id, nome, tipo: 'lista', padrao, min, max, un, ajuda, ...mais });
const ordem = (id, nome, padrao, itens, ajuda, minimo = 0) => ({ id, nome, tipo: 'ordem', padrao, itens, ajuda, minimo });
const esc = (id, nome, padrao, opcoes, ajuda, mais) => ({ id, nome, tipo: 'escolha', padrao, opcoes, ajuda, ...mais });
const texto = (id, nome, padrao, ajuda, mais) => ({ id, nome, tipo: 'texto', padrao, ajuda, ...mais });
const tecla = (id, nome, padrao = '') => ({ id, nome, tipo: 'tecla', padrao });
const cor = (id, nome, ajuda) => ({ id, nome, tipo: 'cor', padrao: '', ajuda });
const G = { guarda: true };

// Gorjeta minima de cada servico, conferida em 27/12/2026 em github.com/kurosaki-sol/Solana-Tx-providers
export const CAMINHOS = {
  jito: { nome: 'Jito', minimo: 0.000001 }, astralane: { nome: 'Astralane', minimo: 0.00001 }, flashblock: { nome: 'FlashBlock', minimo: 0.0001 },
  zeroslot: { nome: '0slot', minimo: 0.001 }, stellium: { nome: 'Stellium', minimo: 0.001 }, aura: { nome: 'Aura', minimo: 0.001 },
};
const REGIOES = [['auto', 'All at the same time'], ['fra', 'Frankfurt'], ['ams', 'Amsterdam'], ['ny', 'New York']];
const CLIQUE = [['um', 'One click'], ['dois', 'Two clicks'], ['segurar', 'Hold']];
const TRAVA = [['nada', 'Allow'], ['avisar', 'Ask'], ['bloquear', 'Block']];
const LADO = [['auto', 'Wherever it fits'], ['dir', 'Right'], ['esq', 'Left']];
export const FATOS = [['og', 'OG'], ['taxa', 'Where the fee goes, or where it launched', 'Fee'], ['dev', 'How much the dev holds', 'Dev'], ['maiores', 'How much the top holders have', 'Top holders'], ['donos', 'Number of holders', 'Holders'], ['gente', 'People trading in 5 min', 'Traders now'], ['valor', 'Market cap', 'Mkt cap'], ['idade', 'Coin age', 'Age'], ['curva', 'How full the curve is', 'Curve'], ['sol', 'SOL in the market', 'SOL in the market'], ['dex', 'Dexscreener paid', 'Dex paid'], ['iguais', 'Others with the same picture and name', 'Copies'], ['volta', 'Cost of getting in and out', 'Round trip'], ['empata', 'SOL that has to come in to break even', 'Break-even']];

export const GRUPOS = [
  { id: 'compra', nome: 'Buying', campos: [
    lista('compra_valores', 'Buy buttons', [0.05, 0.1, 0.25, 0.5], 0.001, 100, 'SOL'),
    n('compra_slippage', 'Buy slippage', 15, 0.1, 99, '%', 'How much less of the coin you accept receiving.'),
    esc('compra_clique', 'Buy with', 'um', CLIQUE),
    n('par_folga', 'Slippage on the pair swap', 0.3, 0.05, 5, '%', 'Only for coins traded against a token from outside pump, like tokenized stocks.', { passo: 0.1 }),
  ] },
  { id: 'venda', nome: 'Selling', campos: [
    lista('venda_partes', 'Sell buttons', [25, 50, 100], 1, 100, '%'),
    n('venda_slippage', 'Sell slippage', 25, 0.1, 99, '%', 'On the way out, getting out matters more than the last cent.'),
    esc('venda_clique', 'Sell with', 'um', CLIQUE),
    sim('venda_inicial', 'Initial button', true, 'Sells just enough to get back what you put in.'),
    sim('venda_fecha_conta', 'Close the coin account when selling all', true, 'Returns the account rent to your wallet.'),
  ] },
  { id: 'envio', nome: 'Sending', nota: 'The cost already counts in practice. Region, resending and waiting only apply to real orders.', campos: [
    n('prioridade_sol', 'Priority fee', 0.0001, 0, 1, 'SOL', 'Goes to the validator, on top of the tip.'),
    ...Object.entries(CAMINHOS).flatMap(([id, c]) => [sim(`${id}_ligado`, c.nome, c.minimo < 0.001, `Minimum tip: ${c.minimo.toLocaleString('en-US', { maximumFractionDigits: 6 })} SOL.`, { junto: `${id}_gorjeta` }), n(`${id}_gorjeta`, `${c.nome} tip`, c.minimo, c.minimo, 1, 'SOL', '', { dentro: true })]),
    sim('envio_rede', 'Also send through the regular network', true, 'No tip. It is the backup if a route refuses.'), sim('simula_antes', 'Check on the network before sending', true, 'Holds back an order that would fail. It runs when the coin opens, so a press almost never waits.'),
    sim('marca_mev', 'MEV protection', true, 'A free mark on every order: Jito refuses any bundle that puts someone in front of you. MEV Mode on your preset, on Axiom or GMGN, goes further.'),
    esc('envio_regiao', 'Server region', 'auto', REGIOES),
    esc('leitura', 'Read the chain through', 'auto', [['auto', 'Automatic'], ['propria', 'My own connection'], ['servidor', 'Tatu server']], 'Prices, balances and holders. With your own connection they come straight from the network to your browser, and nobody shares your limit. Orders always go out through the Tatu server.'),
    n('reenvio_ms', 'Resend every', 400, 0, 5000, 'ms', '0 turns it off.'), n('reenvio_vezes', 'Resend up to', 5, 0, 20, 'times'),
    n('espera_bloco_s', 'Wait for the block for up to', 12, 4, 60, 's', 'After that the button unlocks and the result comes as an alert.'),
    n('preco_idade_ms', 'Use a price read within the last', 1200, 0, 10000, 'ms', '0 reads it again on every click, slower.', G),
    n('limite_calculo', 'Compute limit', 200000, 50000, 1400000, 'CU', '', { passo: 10000 }),
  ] },
  // Nada segura nem pergunta antes de uma ordem. Sairam maximos, reserva, minimo no mercado, teto de gorjeta e o Deixar/Perguntar/Bloquear de OG, GitHub e Mayhem.
  { id: 'painel', nome: 'Panel', comum: true, campos: [
    ordem('painel_blocos', 'Panel parts', ['leitura', 'risco', 'compra', 'venda', 'rodape'], [['leitura', 'Data and profit', 'Data'], ['risco', 'What is left if they sell first', 'Risk'], ['compra', 'Buy'], ['venda', 'Sell'], ['rodape', 'Footer']], '', 1),
    ordem('painel_cabeca', 'Header', ['foto', 'nome', 'modo', 'perfil', 'minimizar'], [['foto', 'Coin picture', 'Picture'], ['nome', 'Coin name', 'Name'], ['modo', 'Practice or live', 'Mode'], ['perfil', 'Profile'], ['atalhos', 'Turns shortcuts on and off', 'Shortcuts'], ['minimizar', 'Minimize']], 'With real money, the live badge always shows.'),
    ordem('rodape_itens', 'Footer', ['curva', 'barra', 'sol', 'saldo', 'posicoes'], [['curva', 'How full the curve is', 'Curve'], ['barra', 'Curve bar', 'Bar'], ['sol', 'SOL in the market', 'SOL'], ['saldo', 'Wallet balance', 'Balance'], ['placar', 'Sell results', 'Result'], ['posicoes', 'Other open coins', 'Positions']]),
    esc('painel_minimiza', 'Minimizes to', 'faixa', [['faixa', 'Strip with the buttons'], ['mini', 'Result only']]),
    n('painel_largura', 'Width', 300, 220, 600, 'px', '', { passo: 10 }), n('painel_letra', 'Text size', 12, 10, 18, 'px'), n('painel_opacidade', 'Opacity', 100, 30, 100, '%', '', { passo: 5 }),
    esc('painel_encaixe', 'Where you press', 'nativo', [['nativo', 'Their own buttons'], ['cima', 'Block above the trade box'], ['lugar', 'Block in place of the trade box'], ['baixo', 'Block below the trade box'], ['solto', 'Floating window']], 'You press the Buy and Sell of Axiom or GMGN, and the order goes out by our route.'),
    esc('painel_tema', 'Colors', 'site', [['site', 'Axiom'], ['escuro', 'Dark'], ['preto', 'Black'], ['claro', 'Light']], 'Axiom follows the theme you use there.'),
    esc('painel_canto', 'Screen corner', 'esq_baixo', [['esq_baixo', 'Bottom left'], ['esq_cima', 'Top left'], ['dir_baixo', 'Bottom right'], ['dir_cima', 'Top right']], 'You can also drag it by the header.'),
    sim('painel_trava', 'Lock in place', false, 'Keeps you from dragging it by accident.'), sim('painel_botao', 'Button on Axiom\'s bar', true, 'Shows and hides the panel.'), n('atualiza_ms', 'Check the price every', 1000, 300, 60000, 'ms', 'The price already arrives the moment it changes. This is only the backup.'),
  ] },
  { id: 'botoes', nome: 'Buttons and colors', comum: true, campos: [
    esc('painel_botoes', 'Shape', 'pilula', [['pilula', 'Pill'], ['redondo', 'Rounded'], ['reto', 'Square']]), sim('painel_cheio', 'Filled buttons', false), n('painel_altura', 'Height', 33, 22, 60, 'px'), n('painel_colunas', 'Most per row', 4, 1, 8, ''),
    cor('cor_compra', 'Buy color'), cor('cor_venda', 'Sell color'),
    ordem('linha_compra', 'Line below the buy buttons', ['condicoes', 'volta'], [['condicoes', 'Slippage and network cost'], ['volta', 'Cost of getting in and out', 'Round trip'], ['empata', 'SOL that has to come in to break even', 'Break-even'], ['prioridade', 'Priority fee only', 'Priority'], ['gorjeta', 'Tips only', 'Tips'], ['saldo', 'Wallet balance', 'Balance']]),
    ordem('linha_venda', 'Line below the sell buttons', ['condicoes', 'paga'], [['condicoes', 'Slippage and network cost'], ['paga', 'What selling everything pays', 'Pays'], ['moedas', 'How many tokens you hold', 'Tokens'], ['parte', 'Your share of all coins', 'Your share']]),
  ] },
  { id: 'topo', nome: 'Top of the panel', comum: true, campos: [
    ordem('fatos_antes', 'Before buying', ['og', 'taxa', 'dev', 'maiores'], FATOS), sim('fatos_sempre', 'Keep this data with an open position', false),
    esc('lucro_em', 'Big profit in', 'pct', [['pct', '%'], ['sol', 'SOL'], ['usd', 'USD'], ['vezes', 'Times']]), esc('lucro_junto', 'And below it', 'sol', [['nada', 'Nothing'], ['pct', '%'], ['sol', 'SOL'], ['usd', 'USD'], ['vezes', 'Times']]),
    ordem('fatos_com', 'Next to the profit', ['entrou', 'vale', 'saiu'], [['entrou', 'How much went in', 'Bought'], ['vale', 'What it is worth', 'Worth'], ['saiu', 'How much came out', 'Sold'], ['moedas', 'How many tokens', 'Tokens'], ['parte', 'Your share of all coins', 'Your share'], ['tempo', 'For how long', 'Time']]), esc('valores_em', 'Position amounts in', 'sol', [['sol', 'SOL'], ['usd', 'USD']]),
    ordem('risco_quem', 'What is left if they sell', ['maiores'], [['maiores', 'The top holders'], ['dev', 'The dev']]), n('maiores_n', 'How many holders count as top', 10, 1, 20, ''),
    esc('dev_conta', 'What counts as the dev', 'junto', [['junto', 'The deployer and whoever bought in the same block'], ['so', 'Only the deployer wallet']], 'Whoever buys in the launch block may be the dev with other wallets, or a bot.'),
    n('dev_mau', 'Dev in red from', 5, 0, 100, '%'), n('maiores_mau', 'Top holders in red from', 40, 0, 100, '%', '', { passo: 5 }),
  ] },
  { id: 'nativo', nome: 'Axiom and GMGN', comum: true, campos: [
    sim('nativo_ligado', 'Tatu on the Buy and Sell', true, 'When off, the buttons go back to Axiom and GMGN, with their 1%.'),
    sim('nativo_treino', 'Practice on the Buy and Sell', false, 'With the extension in practice, the Buy and Sell of Axiom and GMGN stop spending. When off, they stay theirs during practice, so you never miss a real exit.'),
    esc('nativo_gorjeta', 'Network cost of each order', 'tamanho', [['tamanho', 'Sized to the order'], ['preset', 'Always the preset']], 'Sized to the order: pays up to 0.35% of it, which is what landing one block earlier is worth, never above the preset.'),
    esc('nativo_turbo', 'P3 is Turbo', 'briga', [['briga', 'Full tip in a fight'], ['sempre', 'Full tip always'], ['nao', 'Off']], 'With Axiom on P3, the order pays the whole priority and bribe you set there when other people are trading the same coin right now. With nobody around, it goes out cheap.'),
    sim('nativo_pnl', 'Net PnL in your pocket', true, 'With the coin fee and the network cost of the exit already taken out.'), sim('nativo_pct', 'Buy in % of balance', true, 'In Instant Trade, the small arrow next to SOL gets a % option.'),
    sim('nativo_acende', 'Light up Sell when a top holder leaves', true, 'It only lights up. You are the one who sells.'), sim('nativo_cartoes', 'OG, fee and risk in Token Info', true), sim('nativo_forjada', 'Fake pump coins in Token Info and Pulse', true, 'Coins whose address ends in pump but were not launched on pump.fun. Checked on chain.'), sim('nativo_falso', 'Fake trades in Token Info', true, 'Trades from wallets run by the same keys, made to look busy. It only shows up when it is proven on chain.'), sim('nativo_prox', 'Proxima in Token Info', true, 'Wallets that paid the fee of Proxima, a tool that launches and trades with many wallets. It only shows up when the payment is proven on chain.'), sim('nativo_mao', 'Hidden hand in Token Info', true, 'Wallets that paid for each other, proven on chain. It only shows up when there is proof.'), sim('nativo_lore', 'Story in Token Info', true, 'One line on what the coin is about and who posted it. Click it to open the source.'), sim('nativo_og', 'OG label next to the name', true, 'On the oldest copy that migrated, paid Dexscreener and still has $5K in the pool.'),
  ] },
  { id: 'avisos', nome: 'Alerts and sounds', comum: true, campos: [
    esc('recibo_onde', 'Response to each order', 'painel', [['painel', 'Inside the panel'], ['cima', 'Top of the page'], ['baixo', 'Bottom of the page'], ['nada', 'Only on errors']]), n('recibo_s', 'Keep the response for', 4, 1, 60, 's'), n('erro_s', 'Keep the error for', 9, 2, 120, 's'),
    sim('aviso_grandes', 'Warn me when the dev or a top holder leaves', true, 'It only warns. You are the one who sells.'), ordem('aviso_tipos', 'Warn if they', ['vendeu', 'transferiu'], [['vendeu', 'Sold'], ['transferiu', 'Moved to another wallet']], '', 1), n('aviso_minimo', 'For top holders, warn from', 1, 0, 100, '%', 'Share of all coins that exist. A dev exit always warns.', { passo: 0.5 }), n('aviso_segundos', 'Keep this alert for', 15, 3, 120, 's'),
    sim('aviso_fora', 'Also warn about the other coins you hold', true), esc('aviso_onde', 'Alerts outside the panel', 'cima', [['cima', 'Top'], ['baixo', 'Bottom']]),
    sim('som_compra', 'Sound on buy', false, '', { curto: 'You buy' }), sim('som_venda', 'Sound on sell', false, '', { curto: 'You sell' }), sim('som_grande', 'Sound when a top holder leaves', false, '', { curto: 'A top holder leaves' }), sim('som_erro', 'Sound on error', false, '', { curto: 'Something fails' }), n('som_volume', 'Sound volume', 30, 1, 100, '%', '', { passo: 10 }),
  ] },
  { id: 'pesquisa', nome: 'Coin research', comum: true, campos: [
    ordem('ficha_partes', 'What the research shows', ['og', 'historia', 'donos', 'taxa', 'gente', 'contas', 'parecidas', 'nome', 'fontes', 'links'], [['og', 'Which one is the OG', 'OG'], ['historia', 'Story'], ['donos', 'Holders'], ['taxa', 'Fee and GitHub'], ['gente', 'Who is behind it', 'Who made it'], ['contas', 'Big X accounts', 'X accounts'], ['parecidas', 'Coins with a similar idea', 'Similar'], ['nome', 'Same name on other coins', 'Same name'], ['fontes', 'Sources'], ['links', 'Links']], '', 1),
    sim('ficha_auto', 'Open by itself on every coin', false), sim('ficha_tudo', 'Show the full texts', false, 'When off, it shows one sentence and a button to read it all.'), esc('ficha_lado', 'Opens to the', 'auto', LADO), n('ficha_largura', 'Width', 340, 280, 600, 'px', '', { passo: 10 }),
    n('og_min', 'Check the OG again every', 3, 1, 60, 'min'),
    esc('historia_ia', 'AI summary', 'abrir', [['abrir', 'When I open the research'], ['sempre', 'On every coin I open'], ['nunca', 'Never']]),
    esc('ia_completa', 'AI deep research', 'botao', [['botao', 'Only when I ask'], ['junto', 'Right after the summary']], 'Searches the web, big X accounts and similar coins. Takes 1 to 2 minutes and costs much more than the summary.'),
    esc('ia_modelo', 'Deep research model', 'claude-opus-5-6', [['claude-opus-5-6', 'Opus 5.6, best analysis'], ['claude-sonnet-5-6', 'Sonnet 5.6, balanced'], ['claude-haiku-5-5', 'Haiku 5.5, cheapest']]), esc('ia_esforco', 'Depth', 'medium', [['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]),
    n('ia_buscas', 'Most web searches per coin', 5, 1, 10, ''), n('ia_guarda', 'Keep the research for', 12, 0, 168, 'h', 'Opening the same coin again within this time does not cost again.'),
  ] },
  { id: 'lista', nome: 'Coin list', nota: 'The card that opens when you hover over a coin on the site\'s list.', comum: true, campos: [
    sim('lista_ligada', 'Open on hover', true), esc('lista_tecla', 'Open when', 'nada', [['nada', 'Hovering'], ['Alt', 'Holding Alt'], ['Shift', 'Holding Shift']]), n('lista_espera_ms', 'Wait for the mouse to rest for', 250, 0, 3000, 'ms', '', { passo: 50 }),
    ordem('lista_fatos', 'What it shows', ['og', 'taxa', 'dev', 'maiores'], FATOS), sim('lista_risco', 'What is left if they sell first', true), sim('lista_compra', 'Buy buttons', true), esc('lista_lado', 'Opens to the', 'auto', LADO),
    sim('lista_og_antes', 'Work out the OG before I hover', true, 'For the coins in view that are already moving.'), esc('lista_marca', 'OG mark', 'barra', [['nada', 'None'], ['barra', 'Colored bar'], ['texto', 'Bar and points']], 'Green is the OG, red is not, yellow is unsure.'),
  ] },
  { id: 'fora', nome: 'Other tabs and X', nota: 'The panel follows your open position on pages that are not about one coin, and the coins show up below X posts.', comum: true, campos: [
    sim('segue_ligada', 'Take the position to the other tabs', true), esc('segue_forma', 'Shows up as', 'faixa', [['faixa', 'Strip with the buttons'], ['mini', 'Result only'], ['inteiro', 'Full panel']]), sim('segue_compra', 'Buy buttons too', true),
    esc('segue_qual', 'With more than one position, show', 'ultima', [['ultima', 'The last one I bought'], ['maior', 'The biggest'], ['pior', 'The one falling the most']]), sim('todos_sites', 'Show on any site', false, 'Chrome asks for your permission. When off, it works on the sites in Sites and connection.', G),
    sim('aviso_chrome', 'Chrome notification when the panel is out of sight', true, 'When the dev or a top holder leaves a coin you hold.'), n('aviso_horas', 'Watch each position for up to', 12, 1, 168, 'h'),
    sim('x_ligado', 'Coins below X posts', true), ordem('x_fontes', 'What to look for in the post', ['nasceram', 'contratos'], [['nasceram', 'Coins launched from it'], ['contratos', 'Contract written in the text']], '', 1), esc('x_quando', 'Show', 'vivas', [['vivas', 'Only if one is trading now'], ['sempre', 'Even if all are dead']]),
    esc('x_fundo', 'Background on X', 'site', [['site', 'Follows X'], ['painel', 'Same as the panel']]), n('x_moedas', 'Coins per post', 1, 1, 5, ''), n('x_botoes', 'Buy buttons on the post', 2, 0, 6, ''),
  ] },
  { id: 'atalhos', nome: 'Shortcuts', nota: 'Click the field and press the keys. Delete leaves it with no shortcut.', comum: true, campos: [
    sim('atalhos_ligados', 'Use keyboard shortcuts', false), ...[1, 2, 3, 4, 5, 6].map((i) => tecla(`tecla_compra_${i}`, `Buy button ${i}`, i < 5 ? `Alt+${i}` : '')), ...[1, 2, 3, 4].map((i) => tecla(`tecla_venda_${i}`, `Sell button ${i}`)),
    tecla('tecla_vende', 'Sell all', 'Alt+0'), tecla('tecla_inicial', 'Sell the initial'), tecla('tecla_perfil', 'Next profile'), tecla('tecla_pesquisa', 'Open and close the research'), tecla('tecla_forma', 'Minimize and open'), tecla('tecla_esconde', 'Show and hide the panel'),
  ] },
  { id: 'cashback', nome: 'Cashback', comum: true, campos: [sim('cashback_auto', 'Claim it by itself', false, 'Off, you claim with one click. It waits in a vault that only your key opens: no minimum, no deadline. The network charges 0.00001 SOL for each claim.'), n('cashback_cada', 'Every time it reaches', 0.05, 0.005, 10, 'SOL', '', { passo: 0.01 }), sim('cashback_icone', 'Show the amount on the icon', true, 'So you remember to claim.')] },
  { id: 'conexao', nome: 'Connection', comum: true, campos: [lista('sites', 'Sites where the panel opens', ['axiom.trade', 'dexscreener.com', 'x.com'], null, null, '', '', G), texto('rpc', 'Your own RPC', '', 'If filled in, real orders also go out through it.', G), texto('servidor', 'Sending server', '', 'Empty uses ours.', G)] },
];
export const CAMPOS = Object.fromEntries(GRUPOS.flatMap((g) => g.campos.map((c) => [c.id, c])));
export const GRUPO_DE = Object.fromEntries(GRUPOS.flatMap((g) => g.campos.map((c) => [c.id, g.id])));
export const PADRAO = Object.fromEntries(Object.values(CAMPOS).map((c) => [c.id, c.padrao]));
export const SEPARADOS = GRUPOS.filter((g) => !g.comum).map((g) => g.id);
const doGrupo = (g) => GRUPOS.find((x) => x.id === g).campos.map((c) => c.id);
// O que abre quando a pessoa clica em cada parte do painel. Os grupos inteiros tambem abrem de la.
export const PARTES = {
  antes: { nome: 'Before buying', grupo: 'topo', ids: ['fatos_antes', 'maiores_n', 'dev_conta', 'dev_mau', 'maiores_mau', 'fatos_sempre'] }, com: { nome: 'With a position', grupo: 'topo', ids: ['lucro_em', 'lucro_junto', 'fatos_com', 'valores_em', 'fatos_sempre'] },
  risco: { nome: 'If they sell first', grupo: 'avisos', ids: ['risco_quem', 'maiores_n', 'dev_conta', 'aviso_grandes', 'aviso_minimo', 'aviso_segundos'] },
  compra: { nome: 'Buy buttons', grupo: 'botoes', ids: ['compra_valores', 'compra_clique', 'cor_compra', 'painel_colunas'] }, slip_compra: { nome: 'Buy slippage', grupo: 'compra', ids: ['compra_slippage', 'par_folga', 'linha_compra'] },
  venda: { nome: 'Sell buttons', grupo: 'botoes', ids: ['venda_partes', 'venda_clique', 'venda_inicial', 'cor_venda'] }, slip_venda: { nome: 'Sell slippage', grupo: 'venda', ids: ['venda_slippage', 'linha_venda'] },
  rodape: { nome: 'Footer', grupo: 'painel', ids: ['rodape_itens', 'atualiza_ms'] }, ...Object.fromEntries(GRUPOS.map((g) => [`g_${g.id}`, { nome: g.nome, grupo: g.id, ids: doGrupo(g.id) }])),
};
const tudo = (v) => Object.fromEntries(Object.keys(CAMINHOS).map((id) => [`${id}_ligado`, v]));
export const PERFIS = {
  Cheap: {},
  Fast: { ...tudo(true), prioridade_sol: 0.001, simula_antes: false, compra_slippage: 25, venda_slippage: 40 },
};

const br = (x) => Number(x).toLocaleString('en-US', { maximumFractionDigits: 9 });
// Lista de { id, t }: qual opcao esta errada e o que dizer embaixo dela.
export function valida(cfg) {
  const E = []; const erro = (id, t) => E.push({ id, t });
  for (const [id, c] of Object.entries(CAMPOS)) {
    const v = cfg[id]; const fora = (x) => typeof x !== 'number' || !Number.isFinite(x) || x < c.min || x > c.max; const faixa = `Use ${br(c.min)} to ${br(c.max)} ${c.un || ''}`.trim();
    if (c.tipo === 'numero' && fora(v)) erro(id, faixa);
    if (c.tipo === 'lista') { if (!Array.isArray(v) || !v.length) erro(id, 'Keep at least one'); else if (v.length > 12) erro(id, '12 at most'); else if (c.min === null ? v.some((x) => typeof x !== 'string' || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(x)) : v.some(fora)) erro(id, c.min === null ? 'Use just the address, like axiom.trade' : faixa); }
    if (c.tipo === 'ordem' && (!Array.isArray(v) || new Set(v).size !== v.length || v.some((x) => !c.itens.some(([k]) => k === x)))) erro(id, 'Invalid option'); else if (c.tipo === 'ordem' && v.length < c.minimo) erro(id, 'Keep at least one');
    if (c.tipo === 'escolha' && !c.opcoes.some(([k]) => k === v)) erro(id, 'Invalid option');
    if (c.tipo === 'sim' && typeof v !== 'boolean') erro(id, 'Use on or off');
    if ((c.tipo === 'texto' || c.tipo === 'tecla') && typeof v !== 'string') erro(id, 'Use text');
    if (c.tipo === 'texto' && v && !/^https:\/\/[^\s/]+/.test(v)) erro(id, 'Use an address that starts with https://');
    if (c.tipo === 'cor' && !/^(#[0-9a-f]{6})?$/i.test(v)) erro(id, 'Invalid color');
  }
  if (!Object.keys(CAMINHOS).some((id) => cfg[`${id}_ligado`])) erro('jito_ligado', 'Keep at least one sending route on');
  const usadas = new Map(); for (const c of Object.values(CAMPOS)) { const t = c.tipo === 'tecla' && cfg[c.id]; if (!t) continue; if (usadas.has(t)) erro(c.id, `${t} is already: ${usadas.get(t)}`); else usadas.set(t, c.nome); }
  return E;
}
// Opcao que nao existe mais (a venda automatica saiu na 0.3.0) e descartada, venha de perfil salvo ou importado.
export const limpa = (perfil) => Object.fromEntries(Object.entries(perfil || {}).filter(([k]) => Object.hasOwn(CAMPOS, k)));
// O perfil manda nos grupos separados. Nos outros, manda o valor comum a todos.
const soSeparado = (perfil, separados) => Object.fromEntries(Object.entries(limpa(perfil)).filter(([k]) => separados.includes(GRUPO_DE[k])));
export const monta = (perfil, geral = {}, separados = SEPARADOS) => ({ envio_gorjeta: 'todos', ...PADRAO, ...limpa(geral), ...soSeparado(perfil, separados) });
// Para onde uma opcao volta quando a pessoa desfaz a mudanca dela.
export const baseDe = (id, geral = {}, separados = SEPARADOS) => (separados.includes(GRUPO_DE[id]) && Object.hasOwn(geral, id) ? geral[id] : PADRAO[id]);
export const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);
export const ligados = (cfg) => Object.keys(CAMINHOS).filter((id) => cfg[`${id}_ligado`]);

// Ate a 1.2.0 tudo ficava no perfil e o painel tinha outras chaves. Leva o que a pessoa ja tinha mudado.
export function traz12(perfis, ativo) {
  const v = perfis[ativo] || {}; const g = Object.fromEntries(Object.entries(limpa(v)).filter(([k]) => !SEPARADOS.includes(GRUPO_DE[k])));
  if (v.painel_tamanho) g.painel_letra = { compacto: 11, normal: 12, grande: 14 }[v.painel_tamanho] || 12; if (v.painel_recibo === false) g.recibo_onde = 'nada'; if (v.painel_aviso === 'baixo') g.aviso_onde = 'baixo'; if (v.painel_som) for (const s of ['compra', 'venda', 'grande']) g[`som_${s}`] = true;
  if (v.painel_risco === false) g.painel_blocos = PADRAO.painel_blocos.filter((x) => x !== 'risco'); if (v.painel_contas === false) g.linha_compra = ['condicoes']; if (v.painel_og === false) { g.fatos_antes = ['taxa', 'dev', 'maiores']; g.lista_fatos = ['taxa', 'dev', 'maiores']; g.ficha_partes = PADRAO.ficha_partes.filter((x) => x !== 'og'); } if (v.painel_historia === false) g.ficha_partes = (g.ficha_partes || PADRAO.ficha_partes).filter((x) => x !== 'historia');
  return Object.fromEntries(Object.entries(g).filter(([k, x]) => !igual(x, PADRAO[k])));
}

// Custo fora da taxa da pump: o que esta ordem paga de gorjeta e prioridade, em SOL.
export function custoEnvio(cfg) {
  const g = ligados(cfg).map((id) => cfg[`${id}_gorjeta`]); const gorjeta = cfg.envio_gorjeta === 'todos' ? g.reduce((a, b) => a + b, 0) : Math.max(...g);
  return gorjeta + cfg.prioridade_sol + 0.000005;
}
// A taxa (01/01/2027, "Vamos em 80/10/10"): sai 1% de cada ordem, e quase tudo volta para a propria pessoa, como cashback. `casa.bps` e o que NAO volta, em centesimos de % do que ela opera: 20 quer dizer que 20% do 1% fica conosco, ou 0,20% no fim. A carteira e a parte vem do servidor, mas o teto fica aqui dentro: nem um servidor invadido fica com mais de 0,25%.
// Quem trouxe a pessoa, quando a nossa parte se reveza com ele: a parte (em %) e o nome. O preco nao muda, e a pessoa le para onde vai cada metade.
const quemTrouxe = (x) => { const por = String(x.por || '').replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, 40); return Number.isInteger(x.parte) && x.parte > 0 && x.parte <= 100 && por ? { parte: x.parte, por } : null; };
export const casaBoa = (x) => (x && Number.isInteger(x.bps) && x.bps > 0 && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(x.carteira || '') ? { carteira: x.carteira, bps: Number(taxaAceita(BigInt(x.bps))), quem: quemTrouxe(x) } : null);
// O que sai da carteira com a ordem, e o que dela nao volta. Para caber no saldo conta o primeiro; para custo e lucro, o segundo.
export const taxaCasa = (cfg, sol) => (cfg.casa ? (sol * Number(SAI)) / 10000 : 0); export const ficaCasa = (cfg, sol) => (cfg.casa ? (sol * cfg.casa.bps) / 10000 : 0); export const volta = (bps) => 100 - (bps || 0); export const casaTxt = (bps) => `${((bps || 0) / 100).toLocaleString('en-US', { maximumFractionDigits: 2 })}%`;
// Quem paga essa taxa nao le "0% fee" em lugar nenhum: ali entra so o nome.
export const semZero = (s) => String(s).replace(/\b[Tt]he 0% fee/g, 'Tatu').replace(/(?<![\d.,])0%(?: fee)?/g, 'Tatu');
const AMIGO = 'a friend'; /* o link copiado na janelinha nao tem nome */ const quemLeva = (bps, c) => (!c ? '' : ` ${c.parte === 100 ? `That ${casaTxt(bps)}` : c.parte === 50 ? `Half of that ${casaTxt(bps)}` : `${c.parte}% of that ${casaTxt(bps)}`} goes to ${c.por === AMIGO ? 'the friend who sent you' : `${c.por}, who sent you`}.`);
export const fraseTaxa = (bps, c = null) => `1% leaves each order and ${volta(bps)}% of it comes back, so you pay ${casaTxt(bps)}.${quemLeva(bps, c)}`; export const paraQueTaxa = (bps, c = null) => `It waits in a vault that only your key opens, and you claim it with one click on the Tatu icon. You pay ${casaTxt(bps)}.${quemLeva(bps, c)}`;
// So o que a rede exige: SOL para pagar a compra e sobrar a taxa da venda (conta de SOL embrulhado mais a rede). Sem isso a pessoa compra e nao consegue vender.
export const PRA_VENDER = 0.002;
export const falta = (cfg, { sol, saldo }) => (saldo !== undefined && saldo - sol - taxaCasa(cfg, sol) - custoEnvio(cfg) < PRA_VENDER ? `Not enough SOL: the wallet has ${br(Number(saldo.toFixed(4)))} SOL` : null);
