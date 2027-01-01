import Lean
import Tatu
/-!
Escreve em JavaScript as definições provadas em `Tatu/`. É este arquivo gerado que o Tatu roda, e não uma cópia escrita à mão.
Só sabe traduzir o pouco que as definições usam: conta de número natural, sim ou não, se/senão, ficha com campos e lista. Qualquer outra coisa é erro, e não palpite.
As diferenças entre as linguagens são tratadas aqui: no Lean, dividir por zero dá zero, 2 - 5 dá zero, e o resto por zero é o próprio número.
Uso: SAIDA=arquivo lake env lean Gera.lean
-/
open Lean Meta

/-- o que vai para o JavaScript, e com que nome. A ordem importa: cada um só usa os de cima -/
def LISTA : List (Name × String) := ((["SISTEMA", "CALCULO", "CONTAS", "TOKEN", "TOKEN22", "PUMP", "AMM", "JUPITER", "METEORA", "NINGUEM", "REDE"].map fun s => (Name.mkStr `Tatu s, s)) ++ [
  (``Tatu.semTaxa, "semTaxa"), (``Tatu.compra, "compraNoPool"), (``Tatu.bruto, "vendaBruta"), (``Tatu.venda, "vendaNoPool"), (``Tatu.compraCurva, "compraNaCurva"),
  (``Tatu.minimo, "minimoAceito"), (``Tatu.aceita, "taxaAceita"), (``Tatu.casa, "taxaDaCasa"), (``Tatu.SAI, "SAI"), (``Tatu.nossaVez, "nossaVez"), (``Tatu.abre, "abreOg"), (``Tatu.livre, "livre"), (``Tatu.julga, "julga")]) ++
  (["quem", "conta", "numero", "transfere", "transferido", "paraEmbrulho", "paraCofre", "paraCasa", "paraGorjeta", "entraNaPump", "comValor", "semValor", "entraFora", "pedeCalculo", "precoCalculo", "soma", "prioridade", "conhecida", "aprova",
    "curto", "bytes32", "escrevePasso", "escreveTabela", "escreve", "byte", "endereco", "cabe", "paraAssinar", "PRESSA", "passoDeSaque", "aprovaSaque", "paraSacar"].map fun s => (Name.mkStr `Tatu s, s))

/-- o que sai com `export`: o resto é peça interna -/
def FORA : List String := ["semTaxa", "compraNoPool", "vendaBruta", "vendaNoPool", "compraNaCurva", "minimoAceito", "taxaAceita", "taxaDaCasa", "SAI", "nossaVez", "abreOg", "livre", "julga", "aprova", "cabe", "escreve", "paraAssinar", "aprovaSaque", "paraSacar", "NINGUEM", "SISTEMA", "CALCULO", "CONTAS", "TOKEN", "TOKEN22", "PUMP", "AMM", "JUPITER", "METEORA"]

def nomeJs (n : Name) : Option String := (LISTA.find? (·.1 == n)).map (·.2)

/-- o nome de uma variável, como vai no JavaScript. Dois nomes iguais ao mesmo tempo é erro: um esconderia o outro -/
def nomeVar (id : FVarId) : MetaM String := do
  let n := (← id.getUserName).eraseMacroScopes
  let iguais := (← getLCtx).foldl (fun k d => if !d.isImplementationDetail && d.userName.eraseMacroScopes == n then k + 1 else k) 0
  unless iguais == 1 do throwError "nome repetido: {n}"
  return n.toString

mutual
partial def traduz (e : Expr) : MetaM String := do
  let e := e.consumeMData.headBeta
  match e with
  | .fvar id => nomeVar id
  | .lit (.natVal n) => return s!"{n}n"
  | .lit (.strVal s) => return (Json.str s).compress
  | _ =>
    let a := e.getAppArgs
    if let .fvar id := e.getAppFn then return s!"{← nomeVar id}({", ".intercalate (← a.mapM argumento).toList})"
    let some c := e.getAppFn.constName? | throwError "não sei traduzir: {e}"
    let soNat : MetaM Unit := do unless a[0]?.any (·.isConstOf ``Nat) do throwError "só número natural: {e}"
    let dois (op : String) (x y : Expr) : MetaM String := do return s!"({← traduz x} {op} {← traduz y})"
    let chama (f : String) (x y : Expr) : MetaM String := do return s!"{f}({← traduz x}, {← traduz y})"
    match c with
    | ``HMod.hMod => soNat; chama "resto" a[4]! a[5]!
    | ``HPow.hPow => soNat; dois "**" a[4]! a[5]!
    | ``Nat.ble => dois "<=" a[0]! a[1]!
    | ``Nat.blt => dois "<" a[0]! a[1]!
    | ``List.nil => return "[]"
    | ``List.cons => return "[" ++ ", ".intercalate (← itens e) ++ "]"
    | ``HAppend.hAppend =>
      unless a[0]!.isAppOf ``List do throwError "só lista: {e}"
      return "[" ++ ", ".intercalate (← partes e) ++ "]"
    | ``List.length => return s!"BigInt({← traduz a[1]!}.length)"
    | ``List.getD => return s!"({← traduz a[1]!}[{← traduz a[2]!}] ?? {← traduz a[3]!})"
    | ``List.take => return s!"{← traduz a[2]!}.slice(0, Number({← traduz a[1]!}))"
    | ``List.drop => return s!"{← traduz a[2]!}.slice(Number({← traduz a[1]!}))"
    | ``List.range => return s!"ate({← traduz a[0]!})"
    | ``List.map => return s!"{← traduz a[3]!}.map({← funcao a[2]!})"
    | ``List.flatMap => return s!"{← traduz a[3]!}.flatMap({← funcao a[2]!})"
    | ``List.all => return s!"{← traduz a[1]!}.every({← funcao a[2]!})"
    | ``List.contains =>
      unless a[0]!.isConstOf ``Nat do throwError "só lista de número: {e}"
      return s!"{← traduz a[2]!}.includes({← traduz a[3]!})"
    | ``List.foldr => return s!"{← traduz a[4]!}.reduceRight((a, b) => {← funcao2 a[2]!}(b, a), {← traduz a[3]!})"
    | ``List.sum => return s!"{← traduz a[3]!}.reduce((a, b) => a + b, 0n)"
    | ``Bool.true => return "true"
    | ``Bool.false => return "false"
    | ``OfNat.ofNat => soNat; traduz a[1]!
    | ``HAdd.hAdd => soNat; dois "+" a[4]! a[5]!
    | ``HMul.hMul => soNat; dois "*" a[4]! a[5]!
    | ``HDiv.hDiv => soNat; chama "div" a[4]! a[5]!
    | ``HSub.hSub => soNat; chama "menos" a[4]! a[5]!
    | ``Min.min => soNat; chama "menor" a[2]! a[3]!
    | ``Bool.and => dois "&&" a[0]! a[1]!
    | ``Bool.or => dois "||" a[0]! a[1]!
    | ``Bool.not => return s!"!{← traduz a[0]!}"
    | ``bne => if a[0]!.isAppOf ``List then throwError "lista diferente: {e}" else dois "!==" a[2]! a[3]!
    | ``BEq.beq => if a[0]!.isAppOf ``List then chama "iguais" a[2]! a[3]! else dois "===" a[2]! a[3]!
    | ``ite => return s!"({← condicao a[1]!} ? {← traduz a[3]!} : {← traduz a[4]!})"
    | _ =>
      let env ← getEnv
      if let some (.ctorInfo k) := env.find? c then
        if isStructure env k.induct && a.size == k.numParams + k.numFields then
          let campos := getStructureFields env k.induct
          let vs ← (a.extract k.numParams a.size).mapM traduz
          return "{ " ++ ", ".intercalate ((campos.zip vs).map fun (f, v) => s!"{f}: {v}").toList ++ " }"
      if let some p := env.getProjectionFnInfo? c then
        if a.size == p.numParams + 1 then return s!"{← traduz a[p.numParams]!}.{c.getString!}"
      match nomeJs c with
      | some j => if a.isEmpty then return j else return s!"{j}({", ".intercalate (← a.mapM argumento).toList})"
      | none => throwError "não sei traduzir {c}: {e}"
/-- o que se passa para uma função: outra função vai inteira -/
partial def argumento (e : Expr) : MetaM String := do
  if (← whnf (← inferType e)).isForall then funcao e else traduz e
/-- os itens de uma lista escrita por extenso -/
partial def itens (e : Expr) : MetaM (List String) := do
  match e.consumeMData.getAppFnArgs with
  | (``List.nil, _) => return []
  | (``List.cons, #[_, x, r]) => return (← traduz x) :: (← itens r)
  | _ => return [s!"...{← traduz e}"]
/-- listas emendadas -/
partial def partes (e : Expr) : MetaM (List String) := do
  match e.consumeMData.getAppFnArgs with
  | (``HAppend.hAppend, #[_, _, _, _, x, y]) => return (← partes x) ++ (← partes y)
  | _ => itens e
partial def funcao (f : Expr) : MetaM String := do
  if let .fvar id := f.consumeMData then return (← nomeVar id)
  lambdaTelescope (← etaExpand f) fun xs c => do
    unless xs.size == 1 do throwError "função de um item só: {f}"
    let c ← traduz c
    return s!"({← nomeVar xs[0]!.fvarId!}) => {if c.startsWith "{" then s!"({c})" else c}"
partial def funcao2 (f : Expr) : MetaM String := do
  lambdaTelescope f fun xs c => do
    unless xs.size == 2 do throwError "função de dois itens: {f}"
    return s!"(({← nomeVar xs[0]!.fvarId!}, {← nomeVar xs[1]!.fvarId!}) => {← traduz c})"
partial def condicao (p : Expr) : MetaM String := do
  match p.consumeMData.getAppFnArgs with
  | (``Eq, #[t, x, y]) =>
    if t.isConstOf ``Bool && y.isConstOf ``Bool.true then traduz x
    else if t.isConstOf ``Bool && y.isConstOf ``Bool.false then return s!"!{← traduz x}"
    else if t.isConstOf ``Nat then return s!"({← traduz x} === {← traduz y})"
    else throwError "condição que não sei traduzir: {p}"
  | _ => throwError "condição que não sei traduzir: {p}"
end

run_meta do
  let mut linhas := #[
    "// GERADO DO LEAN por prova/Gera.lean. Nao mexer a mao: sem prova nao sai pacote, e a prova refaz este arquivo e para se achar diferenca.",
    "// Cada funcao aqui e a mesma que foi provada em prova/Tatu. As promessas, por extenso, estao em prova/Audita.lean.",
    "const div = (a, b) => (b === 0n ? 0n : a / b); const menos = (a, b) => (a > b ? a - b : 0n); const menor = (a, b) => (a <= b ? a : b); const resto = (a, b) => (b === 0n ? a : a % b); // como o numero natural do Lean",
    "const ate = (n) => Array.from({ length: Number(n) }, (_, i) => BigInt(i)); const iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);"]
  for (n, j) in LISTA do
    let some (.defnInfo d) := (← getEnv).find? n | throwError "{n} não é definição"
    let linha ← lambdaTelescope d.value fun xs corpo => do
      let ps ← xs.mapM fun x => nomeVar x.fvarId!
      let c ← traduz corpo
      let c := if c.startsWith "{" && !ps.isEmpty then s!"({c})" else c
      let ex := if FORA.contains j then "export " else ""
      return if ps.isEmpty then s!"{ex}const {j} = {c};" else s!"{ex}const {j} = ({", ".intercalate ps.toList}) => {c};"
    if let some doc ← findDocString? (← getEnv) n then linhas := linhas.push s!"// {" ".intercalate ((doc.trimAscii.toString.splitOn "\n").map (·.trimAscii.toString))}"
    linhas := linhas.push linha
  IO.FS.writeFile ((← IO.getEnv "SAIDA").getD "/dev/stdout") ("\n".intercalate linhas.toList ++ "\n")
