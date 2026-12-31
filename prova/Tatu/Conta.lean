/-!
As contas do Tatu que mexem com dinheiro, iguais às do JavaScript, e o que elas nunca podem fazer.
Todas são de números inteiros (lamports e unidades cruas da moeda), como na rede.
JS: `src/core/pump.js` (cotaCompra, cotaVenda, comSlippage), `src/core/mercado.js` (aposCompra da curva e noPool, o pool da PumpSwap),
`src/core/ordem.js` (casa, lamports) e `src/core/config.js` (casaBoa).
`B` moedas e `Q` SOL no mercado, `R` moedas ainda à venda na curva, `taxa` e `bps` em centésimos de por cento, `l` lamports, `t` moedas.
Quem garante que o JavaScript é igual a isto é `liga.mjs`, que roda os dois nos mesmos casos.
-/
namespace Tatu

/-- o que sobra de `l` depois da taxa, na compra -/
def semTaxa (taxa l : Nat) : Nat := l * 10000 / (10000 + taxa)
/-- quantas moedas saem de um mercado com `B` moedas e `Q` SOL -/
def compra (B Q taxa l : Nat) : Nat := B * semTaxa taxa l / (Q + semTaxa taxa l)
def bruto (B Q t : Nat) : Nat := t * Q / (B + t)
/-- quanto SOL volta ao vender `t` moedas -/
def venda (B Q taxa t : Nat) : Nat := bruto B Q t - bruto B Q t * taxa / 10000
/-- na curva, a compra para no que ainda está à venda -/
def compraCurva (B Q R taxa l : Nat) : Nat := min (compra B Q taxa l) R
/-- vender tudo logo depois de comprar, no mercado que a compra deixou -/
def voltaPool (B Q taxa l : Nat) : Nat := venda (B - compra B Q taxa l) (Q + semTaxa taxa l) taxa (compra B Q taxa l)
/-- o mesmo na curva; `none` quando a compra leva tudo o que estava à venda -/
def voltaCurva (B Q R taxa l : Nat) : Option Nat := if R ≤ compra B Q taxa l then none else some (voltaPool B Q taxa l)
/-- o que a extensão aceita do servidor como taxa: nunca mais de 25, venha o que vier -/
def aceita (bps : Nat) : Nat := min 25 bps
/-- a nossa taxa sobre a ordem -/
def casa (bps l : Nat) : Nat := l * bps / 10000
/-- o mínimo que a pessoa aceita receber; `c` são centésimos de por cento: 85% = 8500 -/
def minimo (v c : Nat) : Nat := v * c / 10000

theorem semTaxa_le (taxa l : Nat) : semTaxa taxa l ≤ l := by
  unfold semTaxa
  apply Nat.div_le_of_le_mul
  rw [Nat.mul_comm l 10000]
  exact Nat.mul_le_mul_right l (Nat.le_add_right 10000 taxa)

/-- A compra nunca promete mais moeda do que o mercado tem. -/
theorem compra_cabe (B Q taxa l : Nat) : compra B Q taxa l ≤ B := by
  unfold compra
  apply Nat.div_le_of_le_mul
  rw [Nat.mul_comm B]
  exact Nat.mul_le_mul_right B (Nat.le_add_left _ Q)

/-- Comprar e vender em seguida nunca dá lucro na conta: se a tela mostrasse isso, a tela estaria mentindo. -/
theorem ida_e_volta (B Q taxa l : Nat) : voltaPool B Q taxa l ≤ l := by
  unfold voltaPool
  have h1 : venda (B - compra B Q taxa l) (Q + semTaxa taxa l) taxa (compra B Q taxa l)
      ≤ bruto (B - compra B Q taxa l) (Q + semTaxa taxa l) (compra B Q taxa l) := by
    unfold venda
    exact Nat.sub_le _ _
  have h2 : bruto (B - compra B Q taxa l) (Q + semTaxa taxa l) (compra B Q taxa l) ≤ semTaxa taxa l := by
    unfold bruto
    rw [Nat.sub_add_cancel (compra_cabe B Q taxa l)]
    apply Nat.div_le_of_le_mul
    unfold compra
    exact Nat.div_mul_le_self (B * semTaxa taxa l) (Q + semTaxa taxa l)
  exact Nat.le_trans h1 (Nat.le_trans h2 (semTaxa_le taxa l))

theorem curva_cabe (B Q R taxa l : Nat) : compraCurva B Q R taxa l ≤ R ∧ compraCurva B Q R taxa l ≤ B :=
  ⟨Nat.min_le_right _ _, Nat.le_trans (Nat.min_le_left _ _) (compra_cabe B Q taxa l)⟩

theorem ida_e_volta_curva (B Q R taxa l s : Nat) (h : voltaCurva B Q R taxa l = some s) : s ≤ l := by
  unfold voltaCurva at h
  split at h
  · cases h
  · exact Option.some.inj h ▸ ida_e_volta B Q taxa l

theorem casa_ate_25 (bps l : Nat) (h : bps ≤ 25) : casa bps l * 400 ≤ l := by
  have h1 : casa bps l * 10000 ≤ l * 25 := by
    unfold casa
    exact Nat.le_trans (Nat.div_mul_le_self (l * bps) 10000) (Nat.mul_le_mul_left l h)
  have h2 : casa bps l * 400 * 25 ≤ l * 25 := by
    rw [Nat.mul_assoc]
    exact h1
  exact Nat.le_of_mul_le_mul_right h2 (by decide)

/-- Para qualquer taxa que o servidor mande e qualquer valor de ordem, a nossa taxa nunca passa de 0,25%. -/
theorem taxa_tem_teto (bps l : Nat) : casa (aceita bps) l * 400 ≤ l :=
  casa_ate_25 (aceita bps) l (Nat.min_le_left 25 bps)

/-- O mínimo aceito nunca passa do combinado, senão a ordem falharia sempre. -/
theorem minimo_nao_passa (v c : Nat) (h : c ≤ 10000) : minimo v c ≤ v := by
  unfold minimo
  apply Nat.div_le_of_le_mul
  rw [Nat.mul_comm v c]
  exact Nat.mul_le_mul_right v h

/-- E nunca fica abaixo da tolerância escolhida por mais de uma unidade crua, a menor fração que existe. -/
theorem minimo_protege (v c : Nat) : v * c < (minimo v c + 1) * 10000 := by
  unfold minimo
  generalize v * c = y
  omega

end Tatu
