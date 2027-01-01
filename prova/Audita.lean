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
/-- 3. a nossa parte nunca passa da que a pessoa viu, nem de 0,25% de tudo o que ela operou, mande o servidor o que mandar e sejam quantas ordens forem -/
example : SAI = 100 := rfl
example : ∀ bps : Nat, aceita bps ≤ bps ∧ aceita bps ≤ 25 := fun bps => ⟨Nat.min_le_right 25 bps, Nat.min_le_left 25 bps⟩
example : ∀ (bps : Nat) (L : List Nat), (L.foldl (lanca bps) ⟨0, 0⟩).nosso * SAI ≤ aceita bps * (L.foldl (lanca bps) ⟨0, 0⟩).cobrado := a_nossa_parte
example : ∀ (bps : Nat) (V : List Nat), ((V.map (casa SAI)).foldl (lanca bps) ⟨0, 0⟩).nosso * 400 ≤ V.sum := nossa_parte_tem_teto
/-- e ordem contada como nossa que não entrou não estraga a conta: sem ela, a nossa parte continua dentro do combinado -/
example : ∀ bps cobrado nosso taxa : Nat, nossaVez bps cobrado nosso taxa = true → nosso * SAI ≤ aceita bps * cobrado := se_falhar_a_conta_vale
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
/-- 11. só a pessoa assina, toda instrução é conhecida, o que entra na troca não passa do que ela apertou, e a taxa inteira não passa de 1% -/
example : ∀ (o : Ordem) (m : Mensagem), aprova o m = true →
    m.assinam = 1 ∧ quem m 0 = o.dono ∧ (∀ p ∈ m.passos, conhecida o m p = true)
    ∧ soma m (paraEmbrulho o m) ≤ o.valor ∧ soma m (paraCofre o m) + soma m (paraCasa o m) ≤ casa SAI o.base
    ∧ (soma m (paraCasa o m) = 0 ∨ nossaVez o.parte o.cobrado o.nosso (soma m (paraCasa o m)) = true)
    ∧ soma m (paraGorjeta o m) + prioridade m + REDE ≤ o.envio
    ∧ (o.par = 0 → soma m (entraNaPump m) + soma m (entraFora m) ≤ o.valor + o.moedas)
    ∧ (o.par ≠ 0 → soma m (entraNaPump m) ≤ o.par ∧ soma m (entraFora m) ≤ o.valor) := regras
/-- 12. todo o SOL transferido, somado, cabe no valor, no 1% e no envio que a tela mostrou -/
example : ∀ l : Nat, casa SAI l * 100 ≤ l := um_por_cento
example : ∀ (o : Ordem) (m : Mensagem), aprova o m = true →
    soma m (transferido m) + prioridade m + REDE ≤ o.valor + casa SAI o.base + o.envio := nada_alem_do_mandado
/-- 13. SOL só sai da carteira da pessoa, e só para a conta de SOL dela, o cofre dela, a nossa parte ou um endereço conhecido de gorjeta, escrito por extenso -/
example : ∀ (o : Ordem) (m : Mensagem), aprova o m = true → ∀ p ∈ m.passos, transfere m p = true →
    conta m p 0 = o.dono ∧ conta m p 1 ≠ NINGUEM ∧ (conta m p 1 = o.embrulho ∨ conta m p 1 = o.cofre ∨ conta m p 1 = o.casa ∨ conta m p 1 ∈ o.gorjetas) := so_para_conhecidos
/-- 14. ninguém ganha poder sobre as moedas: transferir, autorizar outro ou trocar de dono não passa -/
example : ∀ (o : Ordem) (m : Mensagem), aprova o m = true → ∀ p ∈ m.passos, (quem m p.programa = TOKEN ∨ quem m p.programa = TOKEN22) →
    (p.dados = [9] ∧ conta m p 1 = o.dono ∧ conta m p 2 = o.dono) ∨ (p.dados = [17] ∧ conta m p 0 = o.embrulho) := ninguem_ganha_poder
/-- 15. ordem que paga a nossa parte só é assinada se, contando com ela, o que ficou com a gente continua dentro do que a pessoa viu -/
example : ∀ (o : Ordem) (m : Mensagem), aprova o m = true → soma m (paraCasa o m) ≠ 0 →
    (o.nosso + soma m (paraCasa o m)) * SAI ≤ aceita o.parte * (o.cobrado + soma m (paraCasa o m)) := nossa_parte_dentro_do_visto

/-! O cofre de cashback. `paraSacar` é a única origem dos bytes de um saque. -/

/-- 16. tirar do cofre só tem um destino, a carteira da própria pessoa, e a prioridade gasta nisso tem teto -/
example : PRESSA = 20000 := rfl
example : ∀ (dono cofre : Nat) (m : Mensagem), aprovaSaque dono cofre m = true →
    m.assinam = 1 ∧ quem m 0 = dono ∧ prioridade m ≤ PRESSA
    ∧ ∀ p ∈ m.passos, (p.dados.take 4 = [11, 0, 0, 0] ∧ conta m p 0 = cofre ∧ conta m p 2 = dono) ∨ quem m p.programa = CALCULO := saque_so_volta_para_a_pessoa
/-- 17. se saíram bytes de um saque, eles só podem ser lidos como o saque que foi conferido -/
example : ∀ (dono cofre : Nat) (m : Mensagem), paraSacar dono cofre m ≠ [] →
    leMensagem (paraSacar dono cofre m) = some m ∧ aprovaSaque dono cofre m = true := o_que_se_saca

#print axioms o_que_se_assina
#print axioms o_que_se_saca
#print axioms saque_so_volta_para_a_pessoa
#print axioms nossa_parte_dentro_do_visto
#print axioms regras
#print axioms nada_alem_do_mandado
#print axioms so_para_conhecidos
#print axioms ninguem_ganha_poder
#print axioms compra_cabe
#print axioms curva_cabe
#print axioms ida_e_volta
#print axioms ida_e_volta_curva
#print axioms a_nossa_parte
#print axioms nossa_parte_tem_teto
#print axioms se_falhar_a_conta_vale
#print axioms um_por_cento
#print axioms minimo_nao_passa
#print axioms minimo_protege
#print axioms clique_so_abre_a_og
#print axioms o_antigo_abria_a_rug
#print axioms nunca_as_duas
#print axioms nunca_calado
#print axioms aperto_novo_esquece
#print axioms o_antigo_engolia
#print axioms manda_segurando
