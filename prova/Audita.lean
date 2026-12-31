import Tatu
/-!
As promessas, por extenso. Quem enfraquecer um teorema em `Tatu/` faz este arquivo parar de compilar.
Depois, em que cada uma se apoia: `prova.sh` só aceita os três fundamentos padrão do Lean, e `sorry` não é um deles.
-/
open Tatu

/-- 1. a compra nunca promete mais moeda do que o mercado tem, nem do que está à venda na curva -/
example : ∀ B Q taxa l : Nat, compra B Q taxa l ≤ B := compra_cabe
example : ∀ B Q R taxa l : Nat, compraCurva B Q R taxa l ≤ R ∧ compraCurva B Q R taxa l ≤ B := curva_cabe
/-- 2. comprar e vender em seguida nunca aparece como lucro -/
example : ∀ B Q taxa l : Nat, voltaPool B Q taxa l ≤ l := ida_e_volta
example : ∀ B Q R taxa l s : Nat, voltaCurva B Q R taxa l = some s → s ≤ l := ida_e_volta_curva
/-- 3. a nossa taxa nunca passa de 0,25%, mande o servidor o que mandar -/
example : ∀ bps l : Nat, casa (aceita bps) l * 400 ≤ l := taxa_tem_teto
/-- 4. o mínimo aceito respeita a tolerância escolhida, para cima e para baixo -/
example : ∀ v c : Nat, c ≤ 10000 → minimo v c ≤ v := minimo_nao_passa
example : ∀ v c : Nat, v * c < (minimo v c + 1) * 10000 := minimo_protege
/-- 5. o clique na célula da OG só abre a OG que o servidor confirmou; até a 1.26.1 abria a rug -/
example : ∀ p : Placar, abre p ≠ "" → abre p = p.outra ∧ p.outraTitular = true ∧ p.ehOg = false ∧ abre p ≠ p.aberta := clique_so_abre_a_og
example : ∃ p : Placar, p.ehOg = true ∧ abreAntigo p "6pkTMybS" = "6pkTMybS" := o_antigo_abria_a_rug
/-- 6. um aperto nunca manda as duas ordens, e a nossa nunca sai duas vezes, aconteça o que acontecer entre o apertar e o soltar -/
example : ∀ (s : Aperto) (a : Toque) (meio fim : List Toque), a.aperta = true → (∀ t ∈ meio, t.aperta = false ∧ t.clique = false) →
    (fim = [] ∨ ∃ c, fim = [c] ∧ c.aperta = false ∧ c.clique = true ∧ c.solto = false) →
    nossas s (a :: (meio ++ fim)) + (if axiomRecebe s (a :: (meio ++ fim)) then 1 else 0) ≤ 1 := nunca_as_duas
/-- 7. um aperto completo num botão de ordem nunca some calado: sai a nossa, ou o Axiom recebe, ou a pessoa é avisada -/
example : ∀ (s : Aperto) (a c : Toque) (meio : List Toque), a.aperta = true → a.botao = true → (∀ t ∈ meio, t.aperta = false ∧ t.clique = false) →
    (c.aperta = false ∧ c.clique = true ∧ c.solto = false) → c.dentro = true →
    nossas s (a :: (meio ++ [c])) = 1 ∨ axiomRecebe s (a :: (meio ++ [c])) = true ∨ avisamos s (a :: (meio ++ [c])) = true := nunca_calado
/-- 8. o aperto novo não depende do anterior; até a 1.27.0 dependia, e o segundo aperto sumia -/
example : ∀ (s s' : Aperto) (a : Toque), a.aperta = true → julga s a = julga s' a := aperto_novo_esquece
example : ∃ (s : Aperto) (a : Toque), a.aperta = true ∧ a.botao = true ∧ a.impedida = false ∧ a.rapido = true ∧
    (julgaAntigo s a).segura = true ∧ (julgaAntigo s a).manda = false ∧ (julgaAntigo s a).avisa = false := o_antigo_engolia
/-- 9. sempre que a nossa ordem sai, o Axiom não vê aquele toque -/
example : ∀ (s : Aperto) (t : Toque), (julga s t).manda = true → (julga s t).segura = true := manda_segurando

/-! O que a chave assina. `paraAssinar` é a única origem dos bytes; vazio quer dizer que a ordem não passou. -/

/-- 10. se saíram bytes para assinar, eles só podem ser lidos como a ordem que foi conferida -/
example : ∀ (o : Ordem) (m : Mensagem), paraAssinar o m ≠ [] → leMensagem (paraAssinar o m) = some m ∧ aprova o m = true := o_que_se_assina
/-- 11. só a pessoa assina, toda instrução é conhecida, e o que entra na troca não passa do que ela apertou -/
example : ∀ (o : Ordem) (m : Mensagem), aprova o m = true →
    m.assinam = 1 ∧ quem m 0 = o.dono ∧ (∀ p ∈ m.passos, conhecida o m p = true)
    ∧ soma m (paraEmbrulho o m) ≤ o.valor ∧ soma m (paraCasa o m) ≤ casa 25 o.base
    ∧ soma m (paraGorjeta o m) + prioridade m + REDE ≤ o.envio
    ∧ (o.par = 0 → soma m (entraNaPump m) + soma m (entraFora m) ≤ o.valor + o.moedas)
    ∧ (o.par ≠ 0 → soma m (entraNaPump m) ≤ o.par ∧ soma m (entraFora m) ≤ o.valor) := regras
/-- 12. todo o SOL transferido, somado, cabe no valor, na taxa de até 0,25% e no envio que a tela mostrou -/
example : ∀ (o : Ordem) (m : Mensagem), aprova o m = true →
    soma m (transferido m) + prioridade m + REDE ≤ o.valor + casa 25 o.base + o.envio := nada_alem_do_mandado
/-- 13. SOL só sai da carteira da pessoa, e só para a conta de SOL dela, a nossa taxa ou um endereço conhecido de gorjeta, escrito por extenso -/
example : ∀ (o : Ordem) (m : Mensagem), aprova o m = true → ∀ p ∈ m.passos, transfere m p = true →
    conta m p 0 = o.dono ∧ conta m p 1 ≠ NINGUEM ∧ (conta m p 1 = o.embrulho ∨ conta m p 1 = o.casa ∨ conta m p 1 ∈ o.gorjetas) := so_para_conhecidos
/-- 14. ninguém ganha poder sobre as moedas: transferir, autorizar outro ou trocar de dono não passa -/
example : ∀ (o : Ordem) (m : Mensagem), aprova o m = true → ∀ p ∈ m.passos, (quem m p.programa = TOKEN ∨ quem m p.programa = TOKEN22) →
    (p.dados = [9] ∧ conta m p 1 = o.dono ∧ conta m p 2 = o.dono) ∨ (p.dados = [17] ∧ conta m p 0 = o.embrulho) := ninguem_ganha_poder

#print axioms o_que_se_assina
#print axioms regras
#print axioms nada_alem_do_mandado
#print axioms so_para_conhecidos
#print axioms ninguem_ganha_poder
#print axioms compra_cabe
#print axioms curva_cabe
#print axioms ida_e_volta
#print axioms ida_e_volta_curva
#print axioms taxa_tem_teto
#print axioms minimo_nao_passa
#print axioms minimo_protege
#print axioms clique_so_abre_a_og
#print axioms o_antigo_abria_a_rug
#print axioms nunca_as_duas
#print axioms nunca_calado
#print axioms aperto_novo_esquece
#print axioms o_antigo_engolia
#print axioms manda_segurando
