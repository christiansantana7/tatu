// GERADO DO LEAN por prova/Gera.lean. Nao mexer a mao: sem prova nao sai pacote, e a prova refaz este arquivo e para se achar diferenca.
// Cada funcao aqui e a mesma que foi provada em prova/Tatu. As promessas, por extenso, estao em prova/Audita.lean.
const div = (a, b) => (b === 0n ? 0n : a / b); const menos = (a, b) => (a > b ? a - b : 0n); const menor = (a, b) => (a <= b ? a : b); const resto = (a, b) => (b === 0n ? a : a % b); // como o numero natural do Lean
const ate = (n) => Array.from({ length: Number(n) }, (_, i) => BigInt(i)); const iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// programa do sistema: move SOL: 11111111111111111111111111111111
export const SISTEMA = 0n;
// quanto de cálculo a ordem pede e quanto paga por ele: ComputeBudget111111111111111111111111111111
export const CALCULO = 1368025767066952348686461451745039706232400520618738968488030211887297724416n;
// cria conta de moeda: ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL
export const CONTAS = 63590851936555425018482094543133168213809614203979002813017495418995103889497n;
// moedas: TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA
export const TOKEN = 3106054211088883198575105191760876350940303353676611666299516346430146937001n;
// moedas, programa novo: TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb
export const TOKEN22 = 3106054213517619466333521364411816883583182866730275619636245252638471457788n;
// curva da pump.fun: 6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P
export const PUMP = 605814335005781813025241542787157911726959411820757128006101511735853521072n;
// PumpSwap: pAMMBay6oceH9fJKBRHGP5D4bD4sWpmSwMn52FMfXEA
export const AMM = 5464630119619898166266341678619113288817485149253204375108042491183227316323n;
// Jupiter: JUP6LkbZbjS1jKKwapdHNy74zcZ3tLUZoi5QNyVTaV4
export const JUPITER = 2024512440004304401218460610310738430137902625605816137218628783959189492623n;
// Meteora: cpamdpZCGKUy5JxQXB4dcpGPiikHawvSWAd6mEn1sGG
export const METEORA = 4150552952357806311296800041893419763326785395543983333600872279026800614125n;
// endereço que não existe: o que não está escrito por extenso na ordem
export const NINGUEM = (2n ** 256n);
// a taxa da rede por assinatura
const REDE = 5000n;
// o que sobra de `l` depois da taxa, na compra
export const semTaxa = (taxa, l) => div((l * 10000n), (10000n + taxa));
// quantas moedas saem de um mercado com `B` moedas e `Q` SOL
export const compraNoPool = (B, Q, taxa, l) => div((B * semTaxa(taxa, l)), (Q + semTaxa(taxa, l)));
export const vendaBruta = (B, Q, t) => div((t * Q), (B + t));
// quanto SOL volta ao vender `t` moedas
export const vendaNoPool = (B, Q, taxa, t) => menos(vendaBruta(B, Q, t), div((vendaBruta(B, Q, t) * taxa), 10000n));
// na curva, a compra para no que ainda está à venda
export const compraNaCurva = (B, Q, R, taxa, l) => menor(compraNoPool(B, Q, taxa, l), R);
// o mínimo que a pessoa aceita receber; `c` são centésimos de por cento: 85% = 8500
export const minimoAceito = (v, c) => div((v * c), 10000n);
// a parte que fica com a gente, em centésimos de por cento do que a pessoa opera: nunca mais de 25, mande o servidor o que mandar
export const taxaAceita = (bps) => menor(25n, bps);
// uma taxa sobre a ordem
export const taxaDaCasa = (bps, l) => div((l * bps), 10000n);
// quanto sai de cada ordem: 1%. Vai inteiro para um lugar só, o cofre da pessoa ou a nossa parte
export const SAI = 100n;
// Esta ordem pode ser a nossa? `cobrado` é tudo o que já saiu em taxa desta carteira, `nosso` é o que disso ficou com a gente, e `bps` é a parte que a pessoa viu. Só pode se, contando com ela, a nossa parte continuar dentro do combinado
export const nossaVez = (bps, cobrado, nosso, taxa) => (((nosso + taxa) * SAI) <= (taxaAceita(bps) * (cobrado + taxa)));
// a moeda que o clique na OG abre; vazio = nenhuma
export const abreOg = (p) => (((((p.temOg && !p.ehOg) && p.outraTitular) && (p.outra !== "")) && (p.outra !== p.aberta)) ? p.outra : "");
// nenhum aperto em curso
export const livre = { nosso: false, deles: false, pendente: false };
// o que fazer com cada toque. O aperto novo esquece o anterior; depois dele, o dono não muda até o clique
export const julga = (s, t) => (t.aperta ? ((t.botao && !t.impedida) ? { segura: true, manda: t.rapido, avisa: false, fica: { nosso: true, deles: false, pendente: !t.rapido } } : ((t.botao && t.prometida) ? { segura: true, manda: false, avisa: true, fica: { nosso: true, deles: false, pendente: false } } : { segura: false, manda: false, avisa: false, fica: { nosso: false, deles: true, pendente: false } })) : (t.clique ? (((s.nosso && !t.solto) && (t.dentro || !s.pendente)) ? { segura: (t.dentro || t.botao), manda: s.pendente, avisa: false, fica: livre } : ((s.deles && !t.solto) ? { segura: false, manda: false, avisa: false, fica: livre } : ((t.botao && !t.impedida) ? { segura: true, manda: (!t.rapido || (s.pendente && !t.solto)), avisa: false, fica: livre } : ((t.botao && t.prometida) ? { segura: true, manda: false, avisa: true, fica: livre } : { segura: false, manda: false, avisa: false, fica: livre })))) : { segura: (s.nosso && t.dentro), manda: false, avisa: false, fica: s }));
// o endereço numa posição; o que vem de tabela não está escrito, então é ninguém
const quem = (m, i) => (m.chaves[i] ?? NINGUEM);
// o endereço da conta número `i` da instrução
const conta = (m, p, i) => quem(m, (p.contas[i] ?? NINGUEM));
// número escrito em `n` bytes a partir de `i`, do menor para o maior
const numero = (d, i, n) => d.slice(Number(i)).slice(0, Number(n)).reduceRight((a, b) => ((b, a) => (b + (256n * a)))(b, a), 0n);
// é transferência de SOL?
const transfere = (m, p) => ((quem(m, p.programa) === SISTEMA) && iguais(p.dados.slice(0, Number(4n)), [2n, 0n, 0n, 0n]));
// quanto SOL esta instrução transfere, para quem quer que seja
const transferido = (m, p) => (transfere(m, p) ? numero(p.dados, 4n, 8n) : 0n);
const paraEmbrulho = (o, m, p) => ((conta(m, p, 1n) === o.embrulho) ? transferido(m, p) : 0n);
const paraCofre = (o, m, p) => (((conta(m, p, 1n) !== o.embrulho) && (conta(m, p, 1n) === o.cofre)) ? transferido(m, p) : 0n);
const paraCasa = (o, m, p) => ((((conta(m, p, 1n) !== o.embrulho) && (conta(m, p, 1n) !== o.cofre)) && (conta(m, p, 1n) === o.casa)) ? transferido(m, p) : 0n);
const paraGorjeta = (o, m, p) => ((((conta(m, p, 1n) !== o.embrulho) && (conta(m, p, 1n) !== o.cofre)) && (conta(m, p, 1n) !== o.casa)) ? transferido(m, p) : 0n);
// quanto entra numa troca da pump ou da PumpSwap
const entraNaPump = (m, p) => (((quem(m, p.programa) === PUMP) || (quem(m, p.programa) === AMM)) ? numero(p.dados, 8n, 8n) : 0n);
// na Jupiter, o valor fica a 19 bytes do fim; quando ela troca só o que a venda trouxe, não há valor escrito
const comValor = (p) => (iguais(p.dados.slice(0, Number(8n)), [229n, 23n, 203n, 151n, 122n, 227n, 173n, 42n]) || iguais(p.dados.slice(0, Number(8n)), [193n, 32n, 155n, 51n, 65n, 214n, 156n, 129n]));
const semValor = (p) => ((iguais(p.dados, [228n, 85n, 185n, 112n, 78n, 79n, 77n, 2n]) || iguais(p.dados.slice(0, Number(8n)), [150n, 86n, 71n, 116n, 167n, 93n, 14n, 104n])) || iguais(p.dados.slice(0, Number(8n)), [230n, 121n, 143n, 80n, 119n, 159n, 106n, 170n]));
// quanto entra numa troca da Jupiter ou da Meteora
const entraFora = (m, p) => ((quem(m, p.programa) === METEORA) ? numero(p.dados, 8n, 8n) : (((quem(m, p.programa) === JUPITER) && comValor(p)) ? numero(p.dados, menos(BigInt(p.dados.length), 19n), 8n) : 0n));
const pedeCalculo = (m, p) => (((quem(m, p.programa) === CALCULO) && iguais(p.dados.slice(0, Number(1n)), [2n])) ? numero(p.dados, 1n, 4n) : 0n);
const precoCalculo = (m, p) => (((quem(m, p.programa) === CALCULO) && iguais(p.dados.slice(0, Number(1n)), [3n])) ? numero(p.dados, 1n, 8n) : 0n);
const soma = (m, f) => m.passos.map(f).reduce((a, b) => a + b, 0n);
// o que a prioridade custa, em lamports, arredondado para cima
const prioridade = (m) => div(((soma(m, (p) => pedeCalculo(m, p)) * soma(m, (p) => precoCalculo(m, p))) + 999999n), 1000000n);
// A instrução é de um dos tipos que uma ordem pode ter? Quem recebe SOL tem de estar escrito por extenso: destino escondido em tabela não passa.
const conhecida = (o, m, p) => (((((((((((((transfere(m, p) && (BigInt(p.dados.length) === 12n)) && (BigInt(p.contas.length) === 2n)) && (conta(m, p, 0n) === o.dono)) && (conta(m, p, 1n) !== NINGUEM)) && ((((conta(m, p, 1n) === o.embrulho) || (conta(m, p, 1n) === o.cofre)) || (conta(m, p, 1n) === o.casa)) || o.gorjetas.includes(conta(m, p, 1n)))) || (((quem(m, p.programa) === SISTEMA) && iguais(p.dados, [4n, 0n, 0n, 0n])) && (conta(m, p, 2n) === o.dono))) || ((quem(m, p.programa) === CALCULO) && ((iguais(p.dados.slice(0, Number(1n)), [2n]) && (BigInt(p.dados.length) === 5n)) || (iguais(p.dados.slice(0, Number(1n)), [3n]) && (BigInt(p.dados.length) === 9n))))) || ((((quem(m, p.programa) === CONTAS) && iguais(p.dados, [1n])) && (conta(m, p, 0n) === o.dono)) && (conta(m, p, 2n) === o.dono))) || (((quem(m, p.programa) === TOKEN) || (quem(m, p.programa) === TOKEN22)) && ((((iguais(p.dados, [9n]) && (BigInt(p.contas.length) === 3n)) && (conta(m, p, 1n) === o.dono)) && (conta(m, p, 2n) === o.dono)) || (iguais(p.dados, [17n]) && (conta(m, p, 0n) === o.embrulho))))) || (quem(m, p.programa) === PUMP)) || (quem(m, p.programa) === AMM)) || (quem(m, p.programa) === METEORA)) || ((quem(m, p.programa) === JUPITER) && (comValor(p) || semValor(p))));
// só a pessoa assina; toda instrução é conhecida; e nada passa do que ela mandou
export const aprova = (o, m) => ((((((((((m.assinam === 1n) && (m.assinamLendo === 0n)) && (quem(m, 0n) === o.dono)) && (o.dono !== NINGUEM)) && m.passos.every((p) => conhecida(o, m, p))) && (soma(m, (p) => paraEmbrulho(o, m, p)) <= o.valor)) && ((soma(m, (p) => paraCofre(o, m, p)) + soma(m, (p) => paraCasa(o, m, p))) <= taxaDaCasa(SAI, o.base))) && ((soma(m, (p) => paraCasa(o, m, p)) === 0n) || nossaVez(o.parte, o.cobrado, o.nosso, soma(m, (p) => paraCasa(o, m, p))))) && (((soma(m, (p) => paraGorjeta(o, m, p)) + prioridade(m)) + REDE) <= o.envio)) && ((o.par === 0n) ? ((soma(m, (p) => entraNaPump(m, p)) + soma(m, (p) => entraFora(m, p))) <= (o.valor + o.moedas)) : ((soma(m, (p) => entraNaPump(m, p)) <= o.par) && (soma(m, (p) => entraFora(m, p)) <= o.valor))));
// tamanho de lista, em um ou dois bytes
const curto = (n) => ((n < 128n) ? [n] : [(resto(n, 128n) + 128n), div(n, 128n)]);
// um endereço em 32 bytes, do maior para o menor
const bytes32 = (n) => ate(32n).map((i) => resto(div(n, (256n ** menos(31n, i))), 256n));
const escrevePasso = (p) => [p.programa, ...curto(BigInt(p.contas.length)), ...p.contas, ...curto(BigInt(p.dados.length)), ...p.dados];
const escreveTabela = (t) => [...bytes32(t.chave), ...curto(BigInt(t.grava.length)), ...t.grava, ...curto(BigInt(t.le.length)), ...t.le];
export const escreve = (m) => [128n, m.assinam, m.assinamLendo, m.lendo, ...curto(BigInt(m.chaves.length)), ...m.chaves.flatMap((n) => bytes32(n)), ...bytes32(m.bloco), ...curto(BigInt(m.passos.length)), ...m.passos.flatMap((p) => escrevePasso(p)), ...curto(BigInt(m.tabelas.length)), ...m.tabelas.flatMap((t) => escreveTabela(t))];
const byte = (n) => (n < 256n);
const endereco = (n) => (n < NINGUEM);
// tudo cabe no formato: byte é byte, endereço é endereço, e o total cabe na rede (1.232 bytes, 65 deles da assinatura)
export const cabe = (m) => (((((((byte(m.assinam) && byte(m.assinamLendo)) && byte(m.lendo)) && m.chaves.every((n) => endereco(n))) && endereco(m.bloco)) && m.passos.every((p) => ((byte(p.programa) && p.contas.every((n) => byte(n))) && p.dados.every((n) => byte(n))))) && m.tabelas.every((t) => ((endereco(t.chave) && t.grava.every((n) => byte(n))) && t.le.every((n) => byte(n))))) && (BigInt(escreve(m).length) < 1168n));
// os bytes para a chave assinar. Vazio: a ordem não passou, e nada é assinado
export const paraAssinar = (o, m) => ((cabe(m) && aprova(o, m)) ? escreve(m) : []);
// o máximo que um saque gasta de prioridade, em lamports
const PRESSA = 20000n;
// tirar do cofre para a carteira dela, ou uma das duas instruções de cálculo
const passoDeSaque = (dono, cofre, m, p) => (((((((quem(m, p.programa) === SISTEMA) && iguais(p.dados.slice(0, Number(4n)), [11n, 0n, 0n, 0n])) && (BigInt(p.contas.length) === 3n)) && (conta(m, p, 0n) === cofre)) && (conta(m, p, 1n) === dono)) && (conta(m, p, 2n) === dono)) || ((quem(m, p.programa) === CALCULO) && ((iguais(p.dados.slice(0, Number(1n)), [2n]) && (BigInt(p.dados.length) === 5n)) || (iguais(p.dados.slice(0, Number(1n)), [3n]) && (BigInt(p.dados.length) === 9n)))));
export const aprovaSaque = (dono, cofre, m) => (((((((m.assinam === 1n) && (m.assinamLendo === 0n)) && (quem(m, 0n) === dono)) && (dono !== NINGUEM)) && (cofre !== NINGUEM)) && m.passos.every((p) => passoDeSaque(dono, cofre, m, p))) && (prioridade(m) <= PRESSA));
// os bytes de um saque do cofre. Vazio: não passou, e nada é assinado
export const paraSacar = (dono, cofre, m) => ((cabe(m) && aprovaSaque(dono, cofre, m)) ? escreve(m) : []);
