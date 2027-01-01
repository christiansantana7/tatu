import Tatu.Conta
import Tatu.Enderecos
/-!
A porta por onde o dinheiro sai. JS: `assinaOrdem` em `src/core/cofre.js`, o único lugar em que a chave da pessoa assina.
O JavaScript monta a ordem do jeito que quiser. Aqui se confere o que ela faz, contra o que a pessoa mandou, e só então saem os bytes para assinar.
O que é aprovado é o que é assinado: `escreve` transforma a ordem em bytes, e esses bytes só podem ser lidos de um jeito.
-/
namespace Tatu

/-- uma instrução: que programa, com que contas (posições na lista de endereços) e que dados (bytes) -/
structure Passo where
  programa : Nat
  contas : List Nat
  dados : List Nat
  deriving DecidableEq

/-- endereços que a rede busca numa tabela, por posição -/
structure Tabela where
  chave : Nat
  grava : List Nat
  le : List Nat
  deriving DecidableEq

/-- a transação inteira, antes de virar bytes -/
structure Mensagem where
  assinam : Nat
  assinamLendo : Nat
  lendo : Nat
  chaves : List Nat
  bloco : Nat
  passos : List Passo
  tabelas : List Tabela
  deriving DecidableEq

/-- o que a pessoa mandou fazer -/
structure Ordem where
  /-- a carteira dela -/
  dono : Nat
  /-- a conta de SOL embrulhado dela -/
  embrulho : Nat
  /-- para onde vai a nossa parte da taxa -/
  casa : Nat
  /-- o cofre de cashback dela: um endereço que só a chave dela abre -/
  cofre : Nat
  /-- os endereços conhecidos de gorjeta -/
  gorjetas : List Nat
  /-- na compra, quantos lamports ela apertou; na venda, zero -/
  valor : Nat
  /-- na venda, quantas moedas; na compra, zero -/
  moedas : Nat
  /-- compra em duas trocas: quanto do par a segunda pode usar; zero nas outras -/
  par : Nat
  /-- gorjeta, prioridade e taxa da rede que a tela mostrou -/
  envio : Nat
  /-- sobre quanto a taxa é cobrada -/
  base : Nat
  /-- tudo o que já saiu em taxa desta carteira -/
  cobrado : Nat
  /-- quanto disso ficou com a gente -/
  nosso : Nat
  /-- a parte que a pessoa viu que fica com a gente, em centésimos de por cento do que ela opera -/
  parte : Nat

/-! Ler a ordem. -/

/-- o endereço numa posição; o que vem de tabela não está escrito, então é ninguém -/
def quem (m : Mensagem) (i : Nat) : Nat := m.chaves.getD i NINGUEM
/-- o endereço da conta número `i` da instrução -/
def conta (m : Mensagem) (p : Passo) (i : Nat) : Nat := quem m (p.contas.getD i NINGUEM)
/-- número escrito em `n` bytes a partir de `i`, do menor para o maior -/
def numero (d : List Nat) (i n : Nat) : Nat := ((d.drop i).take n).foldr (fun b a => b + 256 * a) 0
/-- é transferência de SOL? -/
def transfere (m : Mensagem) (p : Passo) : Bool := quem m p.programa == SISTEMA && p.dados.take 4 == [2, 0, 0, 0]
/-- quanto SOL esta instrução transfere, para quem quer que seja -/
def transferido (m : Mensagem) (p : Passo) : Nat := if transfere m p then numero p.dados 4 8 else 0
def paraEmbrulho (o : Ordem) (m : Mensagem) (p : Passo) : Nat := if conta m p 1 == o.embrulho then transferido m p else 0
def paraCofre (o : Ordem) (m : Mensagem) (p : Passo) : Nat := if conta m p 1 != o.embrulho && conta m p 1 == o.cofre then transferido m p else 0
def paraCasa (o : Ordem) (m : Mensagem) (p : Passo) : Nat := if conta m p 1 != o.embrulho && conta m p 1 != o.cofre && conta m p 1 == o.casa then transferido m p else 0
def paraGorjeta (o : Ordem) (m : Mensagem) (p : Passo) : Nat := if conta m p 1 != o.embrulho && conta m p 1 != o.cofre && conta m p 1 != o.casa then transferido m p else 0
/-- quanto entra numa troca da pump ou da PumpSwap -/
def entraNaPump (m : Mensagem) (p : Passo) : Nat := if quem m p.programa == PUMP || quem m p.programa == AMM then numero p.dados 8 8 else 0
/-- na Jupiter, o valor fica a 19 bytes do fim; quando ela troca só o que a venda trouxe, não há valor escrito -/
def comValor (p : Passo) : Bool := p.dados.take 8 == [229, 23, 203, 151, 122, 227, 173, 42] || p.dados.take 8 == [193, 32, 155, 51, 65, 214, 156, 129]
def semValor (p : Passo) : Bool := p.dados == [228, 85, 185, 112, 78, 79, 77, 2] || p.dados.take 8 == [150, 86, 71, 116, 167, 93, 14, 104] || p.dados.take 8 == [230, 121, 143, 80, 119, 159, 106, 170]
/-- quanto entra numa troca da Jupiter ou da Meteora -/
def entraFora (m : Mensagem) (p : Passo) : Nat :=
  if quem m p.programa == METEORA then numero p.dados 8 8
  else if quem m p.programa == JUPITER && comValor p then numero p.dados (p.dados.length - 19) 8 else 0
def pedeCalculo (m : Mensagem) (p : Passo) : Nat := if quem m p.programa == CALCULO && p.dados.take 1 == [2] then numero p.dados 1 4 else 0
def precoCalculo (m : Mensagem) (p : Passo) : Nat := if quem m p.programa == CALCULO && p.dados.take 1 == [3] then numero p.dados 1 8 else 0

def soma (m : Mensagem) (f : Passo → Nat) : Nat := (m.passos.map f).sum
/-- o que a prioridade custa, em lamports, arredondado para cima -/
def prioridade (m : Mensagem) : Nat := (soma m (pedeCalculo m) * soma m (precoCalculo m) + 999999) / 1000000

/-! As regras. -/

/-- A instrução é de um dos tipos que uma ordem pode ter? Quem recebe SOL tem de estar escrito por extenso: destino escondido em tabela não passa. -/
def conhecida (o : Ordem) (m : Mensagem) (p : Passo) : Bool :=
  (transfere m p && p.dados.length == 12 && p.contas.length == 2 && conta m p 0 == o.dono && conta m p 1 != NINGUEM && (conta m p 1 == o.embrulho || conta m p 1 == o.cofre || conta m p 1 == o.casa || o.gorjetas.contains (conta m p 1)))
  || (quem m p.programa == SISTEMA && p.dados == [4, 0, 0, 0] && conta m p 2 == o.dono)
  || (quem m p.programa == CALCULO && ((p.dados.take 1 == [2] && p.dados.length == 5) || (p.dados.take 1 == [3] && p.dados.length == 9)))
  || (quem m p.programa == CONTAS && p.dados == [1] && conta m p 0 == o.dono && conta m p 2 == o.dono)
  || ((quem m p.programa == TOKEN || quem m p.programa == TOKEN22) && ((p.dados == [9] && p.contas.length == 3 && conta m p 1 == o.dono && conta m p 2 == o.dono) || (p.dados == [17] && conta m p 0 == o.embrulho)))
  || quem m p.programa == PUMP || quem m p.programa == AMM || quem m p.programa == METEORA
  || (quem m p.programa == JUPITER && (comValor p || semValor p))

/-- a taxa da rede por assinatura -/
def REDE : Nat := 5000

/-- só a pessoa assina; toda instrução é conhecida; e nada passa do que ela mandou -/
def aprova (o : Ordem) (m : Mensagem) : Bool :=
  m.assinam == 1 && m.assinamLendo == 0 && quem m 0 == o.dono && o.dono != NINGUEM
  && m.passos.all (conhecida o m)
  && Nat.ble (soma m (paraEmbrulho o m)) o.valor
  && Nat.ble (soma m (paraCofre o m) + soma m (paraCasa o m)) (casa SAI o.base)
  && (soma m (paraCasa o m) == 0 || nossaVez o.parte o.cobrado o.nosso (soma m (paraCasa o m)))
  && Nat.ble (soma m (paraGorjeta o m) + prioridade m + REDE) o.envio
  && (if o.par == 0 then Nat.ble (soma m (entraNaPump m) + soma m (entraFora m)) (o.valor + o.moedas)
      else Nat.ble (soma m (entraNaPump m)) o.par && Nat.ble (soma m (entraFora m)) o.valor)

/-! Virar bytes, no formato da Solana. -/

/-- tamanho de lista, em um ou dois bytes -/
def curto (n : Nat) : List Nat := if Nat.blt n 128 then [n] else [n % 128 + 128, n / 128]
/-- um endereço em 32 bytes, do maior para o menor -/
def bytes32 (n : Nat) : List Nat := (List.range 32).map fun i => n / 256 ^ (31 - i) % 256
def escrevePasso (p : Passo) : List Nat := [p.programa] ++ curto p.contas.length ++ p.contas ++ curto p.dados.length ++ p.dados
def escreveTabela (t : Tabela) : List Nat := bytes32 t.chave ++ curto t.grava.length ++ t.grava ++ curto t.le.length ++ t.le
def escreve (m : Mensagem) : List Nat :=
  [128, m.assinam, m.assinamLendo, m.lendo] ++ curto m.chaves.length ++ m.chaves.flatMap bytes32 ++ bytes32 m.bloco
  ++ curto m.passos.length ++ m.passos.flatMap escrevePasso ++ curto m.tabelas.length ++ m.tabelas.flatMap escreveTabela

def byte (n : Nat) : Bool := Nat.blt n 256
def endereco (n : Nat) : Bool := Nat.blt n NINGUEM
/-- tudo cabe no formato: byte é byte, endereço é endereço, e o total cabe na rede (1.232 bytes, 65 deles da assinatura) -/
def cabe (m : Mensagem) : Bool :=
  byte m.assinam && byte m.assinamLendo && byte m.lendo && m.chaves.all endereco && endereco m.bloco
  && m.passos.all (fun p => byte p.programa && p.contas.all byte && p.dados.all byte)
  && m.tabelas.all (fun t => endereco t.chave && t.grava.all byte && t.le.all byte)
  && Nat.blt (escreve m).length 1168

/-- os bytes para a chave assinar. Vazio: a ordem não passou, e nada é assinado -/
def paraAssinar (o : Ordem) (m : Mensagem) : List Nat := if cabe m && aprova o m then escreve m else []

/-! O cofre de cashback. Tirar de lá só tem um destino: a carteira da própria pessoa. -/

/-- o máximo que um saque gasta de prioridade, em lamports -/
def PRESSA : Nat := 20000
/-- tirar do cofre para a carteira dela, ou uma das duas instruções de cálculo -/
def passoDeSaque (dono cofre : Nat) (m : Mensagem) (p : Passo) : Bool :=
  (quem m p.programa == SISTEMA && p.dados.take 4 == [11, 0, 0, 0] && p.contas.length == 3 && conta m p 0 == cofre && conta m p 1 == dono && conta m p 2 == dono)
  || (quem m p.programa == CALCULO && ((p.dados.take 1 == [2] && p.dados.length == 5) || (p.dados.take 1 == [3] && p.dados.length == 9)))
def aprovaSaque (dono cofre : Nat) (m : Mensagem) : Bool :=
  m.assinam == 1 && m.assinamLendo == 0 && quem m 0 == dono && dono != NINGUEM && cofre != NINGUEM
  && m.passos.all (passoDeSaque dono cofre m) && Nat.ble (prioridade m) PRESSA
/-- os bytes de um saque do cofre. Vazio: não passou, e nada é assinado -/
def paraSacar (dono cofre : Nat) (m : Mensagem) : List Nat := if cabe m && aprovaSaque dono cofre m then escreve m else []

end Tatu
