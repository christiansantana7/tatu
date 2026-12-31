import Tatu
/-! Roda as mesmas definições que foram provadas, para `liga.mjs` comparar com o JavaScript. Uma pergunta por linha, uma resposta por linha. -/
open Tatu
def n (s : String) : Nat := s.toNat!
def lista (s : String) : List Nat := if s == "-" || s == "" then [] else (s.splitOn ",").map n
def varios (s : String) : List String := if s == "-" then [] else s.splitOn ";"
def responde : List String → String
  | ["cc", b, q, r, l] => toString (compraCurva (n b) (n q) (n r) 125 (n l))
  | ["cv", b, q, t] => toString (venda (n b) (n q) 125 (n t))
  | ["ci", b, q, r, l] => ((voltaCurva (n b) (n q) (n r) 125 (n l)).map toString).getD "acabou"
  | ["pc", b, q, x, l] => toString (compra (n b) (n q) (n x) (n l))
  | ["pv", b, q, x, t] => toString (venda (n b) (n q) (n x) (n t))
  | ["pi", b, q, x, l] => toString (voltaPool (n b) (n q) (n x) (n l))
  | ["mi", v, c] => toString (minimo (n v) (n c))
  | ["ca", bps, l] => toString (casa (aceita (n bps)) (n l))
  | ["la", l] => toString (n l)
  | ["en", s] => match s with
    | "SISTEMA" => toString SISTEMA | "CALCULO" => toString CALCULO | "CONTAS" => toString CONTAS | "TOKEN" => toString TOKEN | "TOKEN22" => toString TOKEN22
    | "PUMP" => toString PUMP | "AMM" => toString AMM | "JUPITER" => toString JUPITER | "METEORA" => toString METEORA | _ => "??"
  | ["as", o, g, c, ks, b, ps, ts] =>
    match (lista o), (lista c) with
    | [dono, embrulho, da, valor, moedas, par, envio, base], [a, l, e] =>
      let passo (s : String) : Passo := match s.splitOn ":" with | [p, x, d] => ⟨n p, lista x, lista d⟩ | _ => ⟨999, [], []⟩
      let tabela (s : String) : Tabela := match s.splitOn ":" with | [p, x, d] => ⟨n p, lista x, lista d⟩ | _ => ⟨NINGUEM, [], []⟩
      let r := paraAssinar ⟨dono, embrulho, da, lista g, valor, moedas, par, envio, base⟩ ⟨a, l, e, lista ks, n b, (varios ps).map passo, (varios ts).map tabela⟩
      if r.isEmpty then "recusa" else ",".intercalate (r.map toString)
    | _, _ => "??"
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
