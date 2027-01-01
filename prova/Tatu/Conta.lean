/-!
As contas do Tatu que mexem com dinheiro, iguais às do JavaScript, e o que elas nunca podem fazer.
Todas são de números inteiros (lamports e unidades cruas da moeda), como na rede.
JS: `src/core/pump.js` (cotaCompra, cotaVenda, comSlippage), `src/core/mercado.js` (aposCompra da curva e noPool, o pool da PumpSwap),
`src/core/ordem.js` (taxa, nossa, lamports) e `src/core/config.js` (casaBoa).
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
/-- a parte que fica com a gente, em centésimos de por cento do que a pessoa opera: nunca mais de 25, mande o servidor o que mandar -/
def aceita (bps : Nat) : Nat := min 25 bps
/-- uma taxa sobre a ordem -/
def casa (bps l : Nat) : Nat := l * bps / 10000
/-- quanto sai de cada ordem: 1%. Vai inteiro para um lugar só, o cofre da pessoa ou a nossa parte -/
def SAI : Nat := 100
/-- Esta ordem pode ser a nossa? `cobrado` é tudo o que já saiu em taxa desta carteira, `nosso` é o que disso ficou com a gente, e `bps` é a parte que a pessoa viu. Só pode se, contando com ela, a nossa parte continuar dentro do combinado -/
def nossaVez (bps cobrado nosso taxa : Nat) : Bool := Nat.ble ((nosso + taxa) * SAI) (aceita bps * (cobrado + taxa))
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

/-! A conta de uma carteira ao longo do tempo. -/

structure Livro where
  cobrado : Nat
  nosso : Nat

/-- entrou uma ordem: a taxa dela vai inteira para nós, se a conta deixa, ou inteira para o cofre da pessoa -/
def lanca (bps : Nat) (l : Livro) (taxa : Nat) : Livro :=
  ⟨l.cobrado + taxa, if nossaVez bps l.cobrado l.nosso taxa then l.nosso + taxa else l.nosso⟩

theorem lanca_certo (bps : Nat) (l : Livro) (taxa : Nat) (h : l.nosso * SAI ≤ aceita bps * l.cobrado) :
    (lanca bps l taxa).nosso * SAI ≤ aceita bps * (lanca bps l taxa).cobrado := by
  unfold lanca
  cases hv : nossaVez bps l.cobrado l.nosso taxa
  · simp only [Bool.false_eq_true, ite_false]
    exact Nat.le_trans h (Nat.mul_le_mul_left _ (Nat.le_add_right _ _))
  · simp only [ite_true]
    unfold nossaVez at hv
    exact Nat.le_of_ble_eq_true hv

theorem livro_certo (bps : Nat) (L : List Nat) : ∀ l : Livro, l.nosso * SAI ≤ aceita bps * l.cobrado →
    (L.foldl (lanca bps) l).nosso * SAI ≤ aceita bps * (L.foldl (lanca bps) l).cobrado := by
  induction L with
  | nil => intro l h; exact h
  | cons t L ih => intro l h; exact ih _ (lanca_certo bps l t h)

/-- Por mais ordens que sejam, a nossa parte nunca passa da que a pessoa viu. O resto do que saiu está no cofre dela. -/
theorem a_nossa_parte (bps : Nat) (L : List Nat) :
    (L.foldl (lanca bps) ⟨0, 0⟩).nosso * SAI ≤ aceita bps * (L.foldl (lanca bps) ⟨0, 0⟩).cobrado :=
  livro_certo bps L ⟨0, 0⟩ (by simp)

theorem cobrado_soma (bps : Nat) (L : List Nat) : ∀ l : Livro, (L.foldl (lanca bps) l).cobrado = l.cobrado + L.sum := by
  induction L with
  | nil => intro l; simp
  | cons t L ih =>
    intro l
    simp only [List.foldl_cons, List.sum_cons, ih]
    unfold lanca
    simp only [Nat.add_assoc]

theorem um_por_cento (l : Nat) : casa SAI l * 100 ≤ l := by
  unfold casa SAI
  omega

theorem soma_um_por_cento (V : List Nat) : (V.map (casa SAI)).sum * 100 ≤ V.sum := by
  induction V with
  | nil => simp
  | cons v V ih =>
    simp only [List.map_cons, List.sum_cons]
    have := um_por_cento v
    omega

/-- Mande o servidor o que mandar, e sejam quantas ordens forem, o que fica com a gente nunca passa de 0,25% de tudo o que a pessoa operou. -/
theorem nossa_parte_tem_teto (bps : Nat) (V : List Nat) : ((V.map (casa SAI)).foldl (lanca bps) ⟨0, 0⟩).nosso * 400 ≤ V.sum := by
  have h1 := a_nossa_parte bps (V.map (casa SAI))
  have h2 := cobrado_soma bps (V.map (casa SAI)) ⟨0, 0⟩
  have h3 := soma_um_por_cento V
  have h4 : aceita bps * ((V.map (casa SAI)).foldl (lanca bps) ⟨0, 0⟩).cobrado ≤ 25 * ((V.map (casa SAI)).foldl (lanca bps) ⟨0, 0⟩).cobrado :=
    Nat.mul_le_mul_right _ (Nat.min_le_left 25 bps)
  have h5 := Nat.le_trans h1 h4
  simp only [Nat.zero_add] at h2
  rw [h2] at h5
  unfold SAI at h5
  unfold SAI at *
  omega

/-- Ordem que foi contada como nossa e não entrou não estraga a conta: sem ela, a nossa parte continua dentro do combinado. -/
theorem se_falhar_a_conta_vale (bps cobrado nosso taxa : Nat) (h : nossaVez bps cobrado nosso taxa = true) :
    nosso * SAI ≤ aceita bps * cobrado := by
  unfold nossaVez at h
  have h1 := Nat.le_of_ble_eq_true h
  have h2 : aceita bps * taxa ≤ 25 * taxa := Nat.mul_le_mul_right _ (Nat.min_le_left 25 bps)
  rw [Nat.mul_add] at h1
  unfold SAI at h1 ⊢
  omega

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
