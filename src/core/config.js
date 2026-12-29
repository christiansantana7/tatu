// Fonte unica das configuracoes: a pagina de opcoes, o ajuste dentro do painel, a validacao e os perfis saem todos daqui.
// tipo: numero | lista | ordem | escolha | sim | texto | tecla | cor. Nada do que a pessoa ve nem do que a ordem faz fica fora desta lista.
// guarda: protege o dinheiro, entao so muda na pagina da extensao. O painel roda dentro do site e nao consegue mudar.
// comum: o grupo vale para todos os perfis, ate a pessoa separar.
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
const REGIOES = [['auto', 'Todas ao mesmo tempo'], ['fra', 'Frankfurt'], ['ams', 'Amsterdã'], ['ny', 'Nova York']];
const CLIQUE = [['um', 'Um clique'], ['dois', 'Dois cliques'], ['segurar', 'Segurar']];
const TRAVA = [['nada', 'Deixar'], ['avisar', 'Perguntar'], ['bloquear', 'Bloquear']];
const LADO = [['auto', 'Onde couber'], ['dir', 'Direita'], ['esq', 'Esquerda']];
export const FATOS = [['og', 'OG'], ['taxa', 'Para onde vai a taxa, ou onde nasceu', 'Taxa'], ['dev', 'Quanto o dev tem', 'Dev'], ['maiores', 'Quanto os maiores têm', 'Maiores'], ['donos', 'Número de donos', 'Donos'], ['gente', 'Pessoas negociando em 5 min', 'Gente agora'], ['valor', 'Valor de mercado', 'Valor'], ['idade', 'Idade da moeda', 'Idade'], ['curva', 'Quanto da curva encheu', 'Curva'], ['sol', 'SOL no mercado', 'SOL no mercado'], ['dex', 'Dexscreener paga', 'Dex paga'], ['iguais', 'Outras com a mesma foto e nome', 'Iguais'], ['volta', 'Custo de entrar e sair', 'Ida e volta'], ['empata', 'SOL que precisa entrar para empatar', 'Empate']];

export const GRUPOS = [
  { id: 'compra', nome: 'Compra', campos: [
    lista('compra_valores', 'Botões de compra', [0.05, 0.1, 0.25, 0.5], 0.001, 100, 'SOL'),
    n('compra_slippage', 'Slippage da compra', 15, 0.1, 99, '%', 'Quanto a menos de moeda você aceita receber.'),
    esc('compra_clique', 'Comprar com', 'um', CLIQUE),
    n('par_folga', 'Folga na troca do par', 0.3, 0.05, 5, '%', 'Só em moeda negociada contra token de fora da pump, como ação em token.', { passo: 0.1 }),
  ] },
  { id: 'venda', nome: 'Venda', campos: [
    lista('venda_partes', 'Botões de venda', [25, 50, 100], 1, 100, '%'),
    n('venda_slippage', 'Slippage da venda', 25, 0.1, 99, '%', 'Na saída vale mais sair do que ganhar o último centavo.'),
    esc('venda_clique', 'Vender com', 'um', CLIQUE),
    sim('venda_inicial', 'Botão Inicial', true, 'Vende só o bastante para recuperar o que você colocou.'),
    sim('venda_fecha_conta', 'Fechar a conta da moeda ao vender tudo', true, 'Devolve o aluguel da conta para a sua carteira.'),
  ] },
  { id: 'envio', nome: 'Envio', nota: 'O custo já conta no treino. Região, reenvio e espera só valem na ordem de verdade.', campos: [
    n('prioridade_sol', 'Prioridade', 0.0001, 0, 1, 'SOL', 'Vai para o validador, além da gorjeta.'),
    ...Object.entries(CAMINHOS).flatMap(([id, c]) => [sim(`${id}_ligado`, c.nome, c.minimo < 0.001, `Gorjeta mínima: ${c.minimo.toLocaleString('pt-BR', { maximumFractionDigits: 6 })} SOL.`, { junto: `${id}_gorjeta` }), n(`${id}_gorjeta`, `Gorjeta ${c.nome}`, c.minimo, c.minimo, 1, 'SOL', '', { dentro: true })]),
    sim('envio_rede', 'Mandar também pela rede comum', true, 'Sem gorjeta. É a reserva se algum caminho recusar.'), sim('simula_antes', 'Conferir na rede antes de enviar', true, 'Segura a ordem que ia falhar. É feita quando a moeda abre, então o aperto quase nunca espera.'),
    esc('envio_regiao', 'Região dos servidores', 'auto', REGIOES),
    n('reenvio_ms', 'Reenviar a cada', 400, 0, 5000, 'ms', '0 desliga.'), n('reenvio_vezes', 'Reenviar até', 5, 0, 20, 'vezes'),
    n('espera_bloco_s', 'Esperar o bloco por até', 12, 4, 60, 's', 'Depois disso o botão libera e o resultado chega como aviso.'),
    n('preco_idade_ms', 'Usar preço lido há no máximo', 1200, 0, 10000, 'ms', '0 lê de novo a cada clique, mais lento.', G),
    n('limite_calculo', 'Limite de cálculo', 200000, 50000, 1400000, 'CU', '', { passo: 10000 }),
  ] },
  // Nada segura nem pergunta antes de uma ordem. Sairam maximos, reserva, minimo no mercado, teto de gorjeta e o Deixar/Perguntar/Bloquear de OG, GitHub e Mayhem.
  { id: 'painel', nome: 'Painel', comum: true, campos: [
    ordem('painel_blocos', 'Partes do painel', ['leitura', 'risco', 'compra', 'venda', 'rodape'], [['leitura', 'Dados e lucro', 'Dados'], ['risco', 'Quanto sobra se venderem antes', 'Risco'], ['compra', 'Comprar'], ['venda', 'Vender'], ['rodape', 'Rodapé']], '', 1),
    ordem('painel_cabeca', 'Cabeçalho', ['foto', 'nome', 'modo', 'perfil', 'minimizar'], [['foto', 'Foto da moeda', 'Foto'], ['nome', 'Nome da moeda', 'Nome'], ['modo', 'Treino ou valendo', 'Modo'], ['perfil', 'Perfil'], ['atalhos', 'Liga e desliga os atalhos', 'Atalhos'], ['minimizar', 'Minimizar']], 'Com dinheiro de verdade, o selo valendo aparece sempre.'),
    ordem('rodape_itens', 'Rodapé', ['curva', 'barra', 'sol', 'saldo', 'posicoes'], [['curva', 'Quanto da curva encheu', 'Curva'], ['barra', 'Barra da curva', 'Barra'], ['sol', 'SOL no mercado', 'SOL'], ['saldo', 'Saldo da carteira', 'Saldo'], ['placar', 'Resultado das vendas', 'Resultado'], ['posicoes', 'Outras moedas abertas', 'Posições']]),
    esc('painel_minimiza', 'Ao minimizar, vira', 'faixa', [['faixa', 'Faixa com os botões'], ['mini', 'Só o resultado']]),
    n('painel_largura', 'Largura', 300, 220, 600, 'px', '', { passo: 10 }), n('painel_letra', 'Tamanho da letra', 12, 10, 18, 'px'), n('painel_opacidade', 'Opacidade', 100, 30, 100, '%', '', { passo: 5 }),
    esc('painel_encaixe', 'No Axiom', 'nativo', [['nativo', 'Nos botões dele, sem nada na tela'], ['cima', 'Bloco em cima da boleta'], ['lugar', 'Bloco no lugar da boleta'], ['baixo', 'Bloco embaixo da boleta'], ['solto', 'Janela solta']], 'Nos botões dele, você aperta o Buy e o Sell do próprio Axiom, e a ordem sai pela nossa rota.'),
    esc('painel_tema', 'Cores', 'site', [['site', 'Axiom'], ['escuro', 'Escuro'], ['preto', 'Preto'], ['claro', 'Claro']], 'Axiom acompanha o tema que você usa lá.'),
    esc('painel_canto', 'Canto da tela', 'esq_baixo', [['esq_baixo', 'Esquerda, embaixo'], ['esq_cima', 'Esquerda, em cima'], ['dir_baixo', 'Direita, embaixo'], ['dir_cima', 'Direita, em cima']], 'Você também pode arrastar pelo cabeçalho.'),
    sim('painel_trava', 'Travar no lugar', false, 'Não deixa arrastar sem querer.'), sim('painel_botao', 'Botão na barra do Axiom', true, 'Mostra e esconde o painel.'), n('atualiza_ms', 'Conferir o preço a cada', 1000, 300, 60000, 'ms', 'O preço já chega na hora em que muda. Isto é só a reserva.'),
  ] },
  { id: 'botoes', nome: 'Botões e cores', comum: true, campos: [
    esc('painel_botoes', 'Formato', 'pilula', [['pilula', 'Pílula'], ['redondo', 'Arredondado'], ['reto', 'Reto']]), sim('painel_cheio', 'Botões preenchidos', false), n('painel_altura', 'Altura', 33, 22, 60, 'px'), n('painel_colunas', 'Máximo por linha', 4, 1, 8, ''),
    cor('cor_compra', 'Cor da compra'), cor('cor_venda', 'Cor da venda'),
    ordem('linha_compra', 'Linha embaixo da compra', ['condicoes', 'volta'], [['condicoes', 'Slippage e envio'], ['volta', 'Custo de entrar e sair', 'Ida e volta'], ['empata', 'SOL que precisa entrar para empatar', 'Empate'], ['prioridade', 'Só a prioridade', 'Prioridade'], ['gorjeta', 'Só as gorjetas', 'Gorjetas'], ['saldo', 'Saldo da carteira', 'Saldo']]),
    ordem('linha_venda', 'Linha embaixo da venda', ['condicoes', 'paga'], [['condicoes', 'Slippage e envio'], ['paga', 'Quanto paga vender tudo', 'Quanto paga'], ['moedas', 'Quantas moedas você tem', 'Moedas'], ['parte', 'Sua parte de todas as moedas', 'Sua parte']]),
  ] },
  { id: 'topo', nome: 'Topo do painel', comum: true, campos: [
    ordem('fatos_antes', 'Antes de comprar', ['og', 'taxa', 'dev', 'maiores'], FATOS), sim('fatos_sempre', 'Manter esses dados com posição aberta', false),
    esc('lucro_em', 'Lucro grande em', 'pct', [['pct', '%'], ['sol', 'SOL'], ['usd', 'US$'], ['vezes', 'Vezes']]), esc('lucro_junto', 'E embaixo dele', 'sol', [['nada', 'Nada'], ['pct', '%'], ['sol', 'SOL'], ['usd', 'US$'], ['vezes', 'Vezes']]),
    ordem('fatos_com', 'Ao lado do lucro', ['entrou', 'vale', 'saiu'], [['entrou', 'Quanto entrou', 'Entrou'], ['vale', 'Quanto vale', 'Vale'], ['saiu', 'Quanto já saiu', 'Saiu'], ['moedas', 'Quantas moedas', 'Moedas'], ['parte', 'Sua parte de todas as moedas', 'Sua parte'], ['tempo', 'Há quanto tempo', 'Tempo']]), esc('valores_em', 'Valores da posição em', 'sol', [['sol', 'SOL'], ['usd', 'US$']]),
    ordem('risco_quem', 'Quanto sobra se vender', ['maiores'], [['maiores', 'Os maiores donos'], ['dev', 'O dev']]), n('maiores_n', 'Quantos donos contam como maiores', 10, 1, 20, ''),
    esc('dev_conta', 'O que conta como dev', 'junto', [['junto', 'Quem lançou e quem comprou no mesmo bloco'], ['so', 'Só a carteira que lançou']], 'Quem compra no bloco da criação pode ser o próprio dev com outras carteiras, ou robô.'),
    n('dev_mau', 'Dev em vermelho a partir de', 5, 0, 100, '%'), n('maiores_mau', 'Maiores em vermelho a partir de', 40, 0, 100, '%', '', { passo: 5 }),
  ] },
  { id: 'nativo', nome: 'Dentro do Axiom', comum: true, campos: [
    sim('nativo_ligado', 'Tatu nos botões do Axiom', true, 'Desligado, os botões voltam a ser só do Axiom, com a taxa dele.'),
    sim('nativo_treino', 'Treinar nos botões do Axiom', false, 'Com a extensão em treino, o Buy e o Sell do Axiom deixam de gastar. Desligado, em treino eles continuam do Axiom, para você nunca perder uma saída de verdade.'),
    esc('nativo_gorjeta', 'Envio de cada ordem', 'tamanho', [['tamanho', 'Do tamanho da ordem'], ['preset', 'Sempre o do preset']], 'Do tamanho da ordem: paga até 0,35% dela, que é quanto vale chegar um bloco antes, sem passar do que está no preset.'),
    sim('nativo_pnl', 'PnL que sobra no bolso', true, 'Já com a taxa da moeda e o envio da saída descontados.'), sim('nativo_pct', 'Buy em % do saldo', true, 'No Instant Trade, a setinha ao lado de SOL ganha a opção %.'),
    sim('nativo_acende', 'Acender o Sell quando um grande sair', true, 'Só acende. Quem vende é você.'), sim('nativo_cartoes', 'OG, taxa e risco no Token Info', true), sim('nativo_og', 'Etiqueta OG ao lado do nome', true),
    esc('nativo_idioma', 'Textos dentro do Axiom', 'site', [['site', 'No idioma do site'], ['en', 'Inglês'], ['pt', 'Português']]),
  ] },
  { id: 'avisos', nome: 'Avisos e sons', comum: true, campos: [
    esc('recibo_onde', 'Resposta de cada ordem', 'painel', [['painel', 'Dentro do painel'], ['cima', 'No alto da página'], ['baixo', 'Embaixo da página'], ['nada', 'Só se der erro']]), n('recibo_s', 'Deixar a resposta por', 4, 1, 60, 's'), n('erro_s', 'Deixar o erro por', 9, 2, 120, 's'),
    sim('aviso_grandes', 'Avisar quando o dev ou um dos maiores sair', true, 'Só avisa. Quem vende é você.'), ordem('aviso_tipos', 'Avisar se', ['vendeu', 'transferiu'], [['vendeu', 'Vendeu'], ['transferiu', 'Passou para outra carteira']], '', 1), n('aviso_minimo', 'Dos maiores, avisar a partir de', 1, 0, 100, '%', 'Parte de todas as moedas que existem. Saída do dev avisa sempre.', { passo: 0.5 }), n('aviso_segundos', 'Deixar esse aviso por', 15, 3, 120, 's'),
    sim('aviso_fora', 'Avisar também das outras moedas que você tem', true), esc('aviso_onde', 'Avisos fora do painel', 'cima', [['cima', 'No alto'], ['baixo', 'Embaixo']]),
    sim('som_compra', 'Som na compra', false, '', { curto: 'Comprar' }), sim('som_venda', 'Som na venda', false, '', { curto: 'Vender' }), sim('som_grande', 'Som quando um grande sai', false, '', { curto: 'Um grande sair' }), sim('som_erro', 'Som no erro', false, '', { curto: 'Der erro' }), n('som_volume', 'Volume do som', 30, 1, 100, '%', '', { passo: 10 }),
  ] },
  { id: 'pesquisa', nome: 'Pesquisa da moeda', comum: true, campos: [
    ordem('ficha_partes', 'O que a pesquisa mostra', ['og', 'historia', 'donos', 'taxa', 'gente', 'contas', 'parecidas', 'nome', 'fontes', 'links'], [['og', 'Qual é a OG', 'OG'], ['historia', 'História'], ['donos', 'Donos'], ['taxa', 'Taxa e GitHub'], ['gente', 'Quem está por trás', 'Quem fez'], ['contas', 'Contas grandes do X', 'Contas do X'], ['parecidas', 'Moedas com ideia parecida', 'Parecidas'], ['nome', 'Mesmo nome em outras moedas', 'Mesmo nome'], ['fontes', 'Fontes'], ['links', 'Links']], '', 1),
    sim('ficha_auto', 'Abrir sozinha em toda moeda', false), sim('ficha_tudo', 'Mostrar os textos inteiros', false, 'Desligado, mostra uma frase e um botão para ler tudo.'), esc('ficha_lado', 'Abre para a', 'auto', LADO), n('ficha_largura', 'Largura', 340, 280, 600, 'px', '', { passo: 10 }),
    n('og_min', 'Conferir a OG de novo a cada', 3, 1, 60, 'min'),
    esc('historia_ia', 'Resumo da IA', 'abrir', [['abrir', 'Quando eu abrir a pesquisa'], ['sempre', 'Em toda moeda que eu abrir'], ['nunca', 'Nunca']]),
    esc('ia_completa', 'Pesquisa completa da IA', 'botao', [['botao', 'Só quando eu pedir'], ['junto', 'Logo depois do resumo']], 'Busca na web, contas grandes do X e moedas parecidas. Leva de 1 a 2 minutos e gasta bem mais que o resumo.'),
    esc('ia_modelo', 'Modelo da pesquisa completa', 'claude-opus-5-6', [['claude-opus-5-6', 'Opus 5.6, melhor análise'], ['claude-sonnet-5-6', 'Sonnet 5.6, equilíbrio'], ['claude-haiku-5-5', 'Haiku 5.5, mais barato']]), esc('ia_esforco', 'Profundidade', 'medium', [['low', 'Baixa'], ['medium', 'Média'], ['high', 'Alta']]),
    n('ia_buscas', 'Máximo de buscas na web por moeda', 5, 1, 10, ''), n('ia_guarda', 'Guardar a pesquisa por', 12, 0, 168, 'h', 'Reabrir a mesma moeda nesse tempo não gasta de novo.'),
  ] },
  { id: 'lista', nome: 'Lista de moedas', nota: 'O cartão que abre quando você passa o mouse numa moeda da lista do site.', comum: true, campos: [
    sim('lista_ligada', 'Abrir com o mouse em cima', true), esc('lista_tecla', 'Só abrir', 'nada', [['nada', 'Passando o mouse'], ['Alt', 'Segurando Alt'], ['Shift', 'Segurando Shift']]), n('lista_espera_ms', 'Esperar o mouse parado por', 250, 0, 3000, 'ms', '', { passo: 50 }),
    ordem('lista_fatos', 'O que mostra', ['og', 'taxa', 'dev', 'maiores'], FATOS), sim('lista_risco', 'Quanto sobra se venderem antes', true), sim('lista_compra', 'Botões de compra', true), esc('lista_lado', 'Abre para a', 'auto', LADO),
    sim('lista_og_antes', 'Calcular a OG antes de eu passar o mouse', true, 'Vale para as moedas à vista que já têm movimento.'), esc('lista_marca', 'Marca da OG na linha', 'barra', [['nada', 'Nenhuma'], ['barra', 'Barra colorida'], ['texto', 'Barra e pontos']], 'Verde é a OG, vermelho não é, amarelo é dúvida.'),
  ] },
  { id: 'fora', nome: 'Outras abas e X', nota: 'O painel acompanha a posição aberta nas páginas que não são de uma moeda, e as moedas aparecem embaixo do post do X.', comum: true, campos: [
    sim('segue_ligada', 'Levar a posição para as outras abas', true), esc('segue_forma', 'Aparece como', 'faixa', [['faixa', 'Faixa com os botões'], ['mini', 'Só o resultado'], ['inteiro', 'Painel inteiro']]), sim('segue_compra', 'Botões de compra junto', true),
    esc('segue_qual', 'Com mais de uma posição, mostrar', 'ultima', [['ultima', 'A última que comprei'], ['maior', 'A maior'], ['pior', 'A que mais cai']]), sim('todos_sites', 'Mostrar em qualquer site', false, 'O Chrome pede a sua permissão. Desligado, vale nos sites de Sites e conexão.', G),
    sim('aviso_chrome', 'Avisar pelo Chrome com o painel fora da vista', true, 'Quando o dev ou um dos maiores sair de uma moeda que você tem.'), n('aviso_horas', 'Vigiar cada posição por até', 12, 1, 168, 'h'),
    sim('x_ligado', 'Moedas embaixo do post do X', true), ordem('x_fontes', 'O que procurar no post', ['nasceram', 'contratos'], [['nasceram', 'Moedas que nasceram dele'], ['contratos', 'Contrato escrito no texto']], '', 1), esc('x_quando', 'Mostrar', 'vivas', [['vivas', 'Só se alguma tiver negócio agora'], ['sempre', 'Mesmo com todas paradas']]),
    esc('x_fundo', 'Fundo no X', 'site', [['site', 'Acompanha o X'], ['painel', 'Igual ao painel']]), n('x_moedas', 'Moedas por post', 1, 1, 5, ''), n('x_botoes', 'Botões de compra no post', 2, 0, 6, ''),
  ] },
  { id: 'atalhos', nome: 'Atalhos', nota: 'Clique no campo e aperte as teclas. Apagar deixa sem atalho.', comum: true, campos: [
    sim('atalhos_ligados', 'Usar atalhos do teclado', false), ...[1, 2, 3, 4, 5, 6].map((i) => tecla(`tecla_compra_${i}`, `Botão de compra ${i}`, i < 5 ? `Alt+${i}` : '')), ...[1, 2, 3, 4].map((i) => tecla(`tecla_venda_${i}`, `Botão de venda ${i}`)),
    tecla('tecla_vende', 'Vender tudo', 'Alt+0'), tecla('tecla_inicial', 'Vender o inicial'), tecla('tecla_perfil', 'Próximo perfil'), tecla('tecla_pesquisa', 'Abrir e fechar a pesquisa'), tecla('tecla_forma', 'Minimizar e abrir'), tecla('tecla_esconde', 'Mostrar e esconder o painel'),
  ] },
  { id: 'conexao', nome: 'Conexão', comum: true, campos: [lista('sites', 'Sites onde o painel abre', ['axiom.trade', 'dexscreener.com', 'x.com'], null, null, '', '', G), texto('rpc', 'RPC próprio', '', 'Se preencher, a ordem real também sai por ele.', G), texto('servidor', 'Servidor de envio', '', 'Vazio usa o nosso.', G)] },
];
export const CAMPOS = Object.fromEntries(GRUPOS.flatMap((g) => g.campos.map((c) => [c.id, c])));
export const GRUPO_DE = Object.fromEntries(GRUPOS.flatMap((g) => g.campos.map((c) => [c.id, g.id])));
export const PADRAO = Object.fromEntries(Object.values(CAMPOS).map((c) => [c.id, c.padrao]));
export const SEPARADOS = GRUPOS.filter((g) => !g.comum).map((g) => g.id);
const doGrupo = (g) => GRUPOS.find((x) => x.id === g).campos.map((c) => c.id);
// O que abre quando a pessoa clica em cada parte do painel. Os grupos inteiros tambem abrem de la.
export const PARTES = {
  antes: { nome: 'Antes de comprar', grupo: 'topo', ids: ['fatos_antes', 'maiores_n', 'dev_conta', 'dev_mau', 'maiores_mau', 'fatos_sempre'] }, com: { nome: 'Com posição', grupo: 'topo', ids: ['lucro_em', 'lucro_junto', 'fatos_com', 'valores_em', 'fatos_sempre'] },
  risco: { nome: 'Se venderem antes', grupo: 'avisos', ids: ['risco_quem', 'maiores_n', 'dev_conta', 'aviso_grandes', 'aviso_minimo', 'aviso_segundos'] },
  compra: { nome: 'Botões de compra', grupo: 'botoes', ids: ['compra_valores', 'compra_clique', 'cor_compra', 'painel_colunas'] }, slip_compra: { nome: 'Slippage da compra', grupo: 'compra', ids: ['compra_slippage', 'par_folga', 'linha_compra'] },
  venda: { nome: 'Botões de venda', grupo: 'botoes', ids: ['venda_partes', 'venda_clique', 'venda_inicial', 'cor_venda'] }, slip_venda: { nome: 'Slippage da venda', grupo: 'venda', ids: ['venda_slippage', 'linha_venda'] },
  rodape: { nome: 'Rodapé', grupo: 'painel', ids: ['rodape_itens', 'atualiza_ms'] }, ...Object.fromEntries(GRUPOS.map((g) => [`g_${g.id}`, { nome: g.nome, grupo: g.id, ids: doGrupo(g.id) }])),
};
const tudo = (v) => Object.fromEntries(Object.keys(CAMINHOS).map((id) => [`${id}_ligado`, v]));
export const PERFIS = {
  Barato: {},
  'Rápido': { ...tudo(true), prioridade_sol: 0.001, simula_antes: false, compra_slippage: 25, venda_slippage: 40 },
};

const br = (x) => Number(x).toLocaleString('pt-BR', { maximumFractionDigits: 9 });
// Lista de { id, t }: qual opcao esta errada e o que dizer embaixo dela.
export function valida(cfg) {
  const E = []; const erro = (id, t) => E.push({ id, t });
  for (const [id, c] of Object.entries(CAMPOS)) {
    const v = cfg[id]; const fora = (x) => typeof x !== 'number' || !Number.isFinite(x) || x < c.min || x > c.max; const faixa = `Use de ${br(c.min)} a ${br(c.max)} ${c.un || ''}`.trim();
    if (c.tipo === 'numero' && fora(v)) erro(id, faixa);
    if (c.tipo === 'lista') { if (!Array.isArray(v) || !v.length) erro(id, 'Deixe pelo menos um'); else if (v.length > 12) erro(id, 'No máximo 12'); else if (c.min === null ? v.some((x) => typeof x !== 'string' || !/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(x)) : v.some(fora)) erro(id, c.min === null ? 'Use só o endereço, como axiom.trade' : faixa); }
    if (c.tipo === 'ordem' && (!Array.isArray(v) || new Set(v).size !== v.length || v.some((x) => !c.itens.some(([k]) => k === x)))) erro(id, 'Opção inválida'); else if (c.tipo === 'ordem' && v.length < c.minimo) erro(id, 'Deixe pelo menos um');
    if (c.tipo === 'escolha' && !c.opcoes.some(([k]) => k === v)) erro(id, 'Opção inválida');
    if (c.tipo === 'sim' && typeof v !== 'boolean') erro(id, 'Use ligado ou desligado');
    if ((c.tipo === 'texto' || c.tipo === 'tecla') && typeof v !== 'string') erro(id, 'Use texto');
    if (c.tipo === 'texto' && v && !/^https:\/\/[^\s/]+/.test(v)) erro(id, 'Use um endereço que comece com https://');
    if (c.tipo === 'cor' && !/^(#[0-9a-f]{6})?$/i.test(v)) erro(id, 'Cor inválida');
  }
  if (!Object.keys(CAMINHOS).some((id) => cfg[`${id}_ligado`])) erro('jito_ligado', 'Deixe pelo menos um caminho de envio ligado');
  const usadas = new Map(); for (const c of Object.values(CAMPOS)) { const t = c.tipo === 'tecla' && cfg[c.id]; if (!t) continue; if (usadas.has(t)) erro(c.id, `${t} já é: ${usadas.get(t)}`); else usadas.set(t, c.nome); }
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
// Taxa do grupo: um pedaco de cada ordem de quem entrou por convite vai para quem mantem o servidor. O convite e a tela de ligar dizem quanto e para quem, antes da primeira ordem. A carteira e o tamanho vem do servidor, mas o teto fica aqui dentro: nem um servidor invadido cobra mais que 0,25%.
export const CASA_MAX = 25; export const casaBoa = (x) => (x && Number.isInteger(x.bps) && x.bps > 0 && /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(x.carteira || '') ? { carteira: x.carteira, bps: Math.min(CASA_MAX, x.bps) } : null);
export const taxaCasa = (cfg, sol) => (cfg.casa ? (sol * cfg.casa.bps) / 10000 : 0); export const casaTxt = (bps, pt = true) => `${((bps || 0) / 100).toLocaleString(pt ? 'pt-BR' : 'en-US', { maximumFractionDigits: 2 })}%`;
// Quem paga essa taxa nao le "0% fee" em lugar nenhum: ali entra so o nome.
export const semZero = (s) => String(s).replace(/Ligar 0% fee/g, 'Ligar o Tatu').replace(/\b[Tt]he 0% fee/g, 'Tatu').replace(/a taxa 0%/g, 'o Tatu').replace(/com (?:taxa 0%|0% fee)/g, 'com o Tatu').replace(/(?<![\d.,])(?:taxa 0%|0% fee|0%)/g, 'Tatu');
export const fraseTaxa = (bps) => `${casaTxt(bps)} de cada ordem vai para quem faz o Tatu e mantém o servidor que entrega ela rápido.`;
// So o que a rede exige: SOL para pagar a compra e sobrar a taxa da venda (conta de SOL embrulhado mais a rede). Sem isso a pessoa compra e nao consegue vender.
export const PRA_VENDER = 0.002;
export const falta = (cfg, { sol, saldo }) => (saldo !== undefined && saldo - sol - taxaCasa(cfg, sol) - custoEnvio(cfg) < PRA_VENDER ? `Saldo insuficiente: a carteira tem ${br(Number(saldo.toFixed(4)))} SOL` : null);
