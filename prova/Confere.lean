import Tatu
/-! Roda as mesmas definições que foram provadas, para `liga.mjs` comparar com o JavaScript. Uma pergunta por linha, uma resposta por linha. -/
open Tatu
def n (s : String) : Nat := s.toNat!
def lista (s : String) : List Nat := if s == "-" || s == "" then [] else (s.splitOn ",").map n
def varios (s : String) : List String := if s == "-" then [] else s.splitOn ";"
def passo (s : String) : Passo := match s.splitOn ":" with | [p, x, d] => ⟨n p, lista x, lista d⟩ | _ => ⟨999, [], []⟩
def tabela (s : String) : Tabela := match s.splitOn ":" with | [p, x, d] => ⟨n p, lista x, lista d⟩ | _ => ⟨NINGUEM, [], []⟩
def transacao (c ks b ps ts : String) : Option Mensagem := match lista c with
  | [a, l, e] => some ⟨a, l, e, lista ks, n b, (varios ps).map passo, (varios ts).map tabela⟩
  | _ => none
def assinado (r : List Nat) : String := if r.isEmpty then "recusa" else ",".intercalate (r.map toString)
def responde : List String → String
  | ["cc", b, q, r, l] => toString (compraCurva (n b) (n q) (n r) 125 (n l))
  | ["cv", b, q, t] => toString (venda (n b) (n q) 125 (n t))
  | ["ci", b, q, r, l] => ((voltaCurva (n b) (n q) (n r) 125 (n l)).map toString).getD "acabou"
  | ["pc", b, q, x, l] => toString (compra (n b) (n q) (n x) (n l))
  | ["pv", b, q, x, t] => toString (venda (n b) (n q) (n x) (n t))
  | ["pi", b, q, x, l] => toString (voltaPool (n b) (n q) (n x) (n l))
  | ["mi", v, c] => toString (minimo (n v) (n c))
  | ["ac", bps] => toString (aceita (n bps))
  | ["ca", l] => toString (casa SAI (n l))
  | ["ve", bps, cobrado, nosso, taxa] => if nossaVez (n bps) (n cobrado) (n nosso) (n taxa) then "nossa" else "cofre"
  | ["la", l] => toString (n l)
  | ["en", s] => match s with
    | "SISTEMA" => toString SISTEMA | "CALCULO" => toString CALCULO | "CONTAS" => toString CONTAS | "TOKEN" => toString TOKEN | "TOKEN22" => toString TOKEN22
    | "PUMP" => toString PUMP | "AMM" => toString AMM | "JUPITER" => toString JUPITER | "METEORA" => toString METEORA | _ => "??"
  | ["as", o, g, c, ks, b, ps, ts] =>
    match lista o, transacao c ks b ps ts with
    | [dono, embrulho, da, cofre, valor, moedas, par, envio, base, cobrado, nosso, parte], some m =>
      assinado (paraAssinar ⟨dono, embrulho, da, cofre, lista g, valor, moedas, par, envio, base, cobrado, nosso, parte⟩ m)
    | _, _ => "??"
  | ["sa", dono, cofre, c, ks, b, ps, ts] =>
    match transacao c ks b ps ts with
    | some m => assinado (paraSacar (n dono) (n cofre) m)
    | none => "??"
  | ["og", aberta, eh, tem, outra, titular] =>
    let r := abre ⟨aberta, eh == "1", tem == "1", if outra == "-" then "" else outra, titular == "1"⟩
    if r == "" then "nada" else r
  | ["ju", x] => match x.toList.map (· == '1') with
    | [n, d, p, a, c, s, de, b, i, pr, r] =>
      let j := julga ⟨n, d, p⟩ ⟨a, c, s, de, b, i, pr, r⟩
      String.ofList ([j.segura, j.manda, j.avisa, j.fica.nosso, j.fica.deles, j.fica.pendente].map fun v => if v then '1' else '0')
    | _ => "??"
  | x => s!"?? {x}"
partial def main : IO Unit := do
  let e ← IO.getStdin
  let s ← IO.getStdout
  let rec vai : IO Unit := do
    let l ← e.getLine
    if l.isEmpty then return ()
    s.putStrLn (responde (l.trimAscii.toString.splitOn " "))
    vai
  vai
