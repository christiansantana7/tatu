/-!
O clique na célula da OG. JS: `ogAbre` em `src/ext/noaxiom.js`, que só entrega o que o servidor mandou para `abre`.
Em 30/12/2026, 22h20, o clique numa moeda que já era OG + Main abriu a segunda colocada, uma rug.
-/
namespace Tatu

structure Placar where
  aberta : String
  ehOg : Bool
  temOg : Bool
  outra : String
  outraTitular : Bool

/-- a moeda que o clique na OG abre; vazio = nenhuma -/
def abre (p : Placar) : String :=
  if p.temOg && !p.ehOg && p.outraTitular && p.outra != "" && p.outra != p.aberta then p.outra else ""

/-- Se o clique abre alguma moeda, ela é a OG, a aberta não era, e não é a mesma. Para qualquer resposta do servidor. -/
theorem clique_so_abre_a_og (p : Placar) (h : abre p ≠ "") :
    abre p = p.outra ∧ p.outraTitular = true ∧ p.ehOg = false ∧ abre p ≠ p.aberta := by
  unfold abre at h ⊢
  split at h
  · next hc =>
    rw [ite_eq_left hc]
    simp at hc
    exact ⟨rfl, hc.1.1.2, hc.1.1.1.2, hc.2⟩
  · exact absurd rfl h

/-- como era até a 1.26.1: sem OG para abrir, ia para a favorita -/
def abreAntigo (p : Placar) (favorita : String) : String :=
  if p.temOg && !p.ehOg && p.outra != "" then p.outra else if favorita != "" then favorita else p.outra

/-- O caso real: a moeda aberta já era a OG, e o clique antigo abria a rug. -/
theorem o_antigo_abria_a_rug : ∃ p : Placar, p.ehOg = true ∧ abreAntigo p "6pkTMybS" = "6pkTMybS" :=
  ⟨⟨"DLgPW34H", true, true, "6pkTMybS", false⟩, rfl, rfl⟩

end Tatu
