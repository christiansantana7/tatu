import Tatu.Assina
/-!
O que fica garantido sobre tudo o que a chave assina.
-/
namespace Tatu

/-! O dinheiro. -/

theorem soma_quatro (L : List Passo) (t a b c d : Passo → Nat) (h : ∀ p, t p = a p + b p + c p + d p) :
    (L.map t).sum = (L.map a).sum + (L.map b).sum + (L.map c).sum + (L.map d).sum := by
  induction L with
  | nil => rfl
  | cons p L ih =>
    simp only [List.map_cons, List.sum_cons, ih, h p]
    omega

/-- cada transferência de SOL cai em uma gaveta só, e nenhuma fica de fora -/
theorem reparte (o : Ordem) (m : Mensagem) (p : Passo) :
    transferido m p = paraEmbrulho o m p + paraCofre o m p + paraCasa o m p + paraGorjeta o m p := by
  unfold paraEmbrulho paraCofre paraCasa paraGorjeta
  cases h1 : (conta m p 1 == o.embrulho) <;> cases h2 : (conta m p 1 == o.cofre) <;> cases h3 : (conta m p 1 == o.casa) <;> simp [bne, h1, h2, h3]

/-- o que `aprova` confere, em palavras de matemática -/
theorem regras (o : Ordem) (m : Mensagem) (h : aprova o m = true) :
    m.assinam = 1 ∧ quem m 0 = o.dono ∧ (∀ p ∈ m.passos, conhecida o m p = true)
    ∧ soma m (paraEmbrulho o m) ≤ o.valor ∧ soma m (paraCofre o m) + soma m (paraCasa o m) ≤ casa SAI o.base
    ∧ (soma m (paraCasa o m) = 0 ∨ nossaVez o.parte o.cobrado o.nosso (soma m (paraCasa o m)) = true)
    ∧ soma m (paraGorjeta o m) + prioridade m + REDE ≤ o.envio
    ∧ (o.par = 0 → soma m (entraNaPump m) + soma m (entraFora m) ≤ o.valor + o.moedas)
    ∧ (o.par ≠ 0 → soma m (entraNaPump m) ≤ o.par ∧ soma m (entraFora m) ≤ o.valor) := by
  unfold aprova at h
  simp only [Bool.and_eq_true, Bool.or_eq_true, beq_iff_eq, List.all_eq_true, Nat.ble_eq] at h
  obtain ⟨⟨⟨⟨⟨⟨⟨⟨⟨h1, _⟩, h3⟩, _⟩, h5⟩, h6⟩, h7⟩, hv⟩, h8⟩, h9⟩ := h
  refine ⟨h1, h3, h5, h6, h7, hv, h8, ?_, ?_⟩
  · intro hp
    simp only [hp, ite_true, Nat.ble_eq] at h9
    exact h9
  · intro hp
    simp only [hp, ite_false, Bool.and_eq_true, Nat.ble_eq] at h9
    exact h9

/-- Ordem que paga a nossa parte só é assinada se, contando com ela, o que ficou com a gente continua dentro do que a pessoa viu, e nunca acima de um quarto do que saiu em taxa. -/
theorem nossa_parte_dentro_do_visto (o : Ordem) (m : Mensagem) (h : aprova o m = true) (hp : soma m (paraCasa o m) ≠ 0) :
    (o.nosso + soma m (paraCasa o m)) * SAI ≤ aceita o.parte * (o.cobrado + soma m (paraCasa o m)) := by
  rcases (regras o m h).2.2.2.2.2.1 with h0 | h0
  · exact absurd h0 hp
  · unfold nossaVez at h0
    exact Nat.le_of_ble_eq_true h0

/-- Todo o SOL que a ordem transfere, some-se o que se somar, cabe no valor, no 1% e no envio que a tela mostrou. -/
theorem nada_alem_do_mandado (o : Ordem) (m : Mensagem) (h : aprova o m = true) :
    soma m (transferido m) + prioridade m + REDE ≤ o.valor + casa SAI o.base + o.envio := by
  obtain ⟨_, _, _, h1, h2, _, h3, _, _⟩ := regras o m h
  have hs : soma m (transferido m) = soma m (paraEmbrulho o m) + soma m (paraCofre o m) + soma m (paraCasa o m) + soma m (paraGorjeta o m) :=
    soma_quatro m.passos _ _ _ _ _ (reparte o m)
  omega

/-- SOL só sai da carteira da pessoa, e só vai para a conta de SOL dela, para o cofre dela, para a nossa parte ou para um endereço conhecido de gorjeta, sempre escrito por extenso. -/
theorem so_para_conhecidos (o : Ordem) (m : Mensagem) (h : aprova o m = true) (p : Passo) (hp : p ∈ m.passos) (ht : transfere m p = true) :
    conta m p 0 = o.dono ∧ conta m p 1 ≠ NINGUEM ∧ (conta m p 1 = o.embrulho ∨ conta m p 1 = o.cofre ∨ conta m p 1 = o.casa ∨ conta m p 1 ∈ o.gorjetas) := by
  have hc := (regras o m h).2.2.1 p hp
  unfold transfere at ht
  simp only [Bool.and_eq_true, beq_iff_eq] at ht
  obtain ⟨hs, hd⟩ := ht
  unfold conhecida at hc
  simp only [Bool.or_eq_true, Bool.and_eq_true, beq_iff_eq, bne_iff_ne, List.contains_iff_mem, hs] at hc
  have n1 : SISTEMA ≠ CALCULO := by decide
  have n2 : SISTEMA ≠ CONTAS := by decide
  have n3 : SISTEMA ≠ TOKEN := by decide
  have n4 : SISTEMA ≠ TOKEN22 := by decide
  have n5 : SISTEMA ≠ PUMP := by decide
  have n6 : SISTEMA ≠ AMM := by decide
  have n7 : SISTEMA ≠ METEORA := by decide
  have n8 : SISTEMA ≠ JUPITER := by decide
  simp only [n1, n2, n3, n4, n5, n6, n7, n8, false_and, or_false, or_self] at hc
  rcases hc with hc | hc
  · refine ⟨hc.1.1.2, hc.1.2, ?_⟩
    rcases hc.2 with ((h | h) | h) | h
    · exact Or.inl h
    · exact Or.inr (Or.inl h)
    · exact Or.inr (Or.inr (Or.inl h))
    · exact Or.inr (Or.inr (Or.inr h))
  · rw [hc.1.2] at hd
    simp at hd

/-- Ninguém ganha poder sobre as moedas: nos programas de moeda, a ordem só fecha conta devolvendo o SOL para a pessoa, ou acerta o saldo do SOL embrulhado dela. Transferir, autorizar outro ou trocar de dono não passa. -/
theorem ninguem_ganha_poder (o : Ordem) (m : Mensagem) (h : aprova o m = true) (p : Passo) (hp : p ∈ m.passos)
    (ht : quem m p.programa = TOKEN ∨ quem m p.programa = TOKEN22) :
    (p.dados = [9] ∧ conta m p 1 = o.dono ∧ conta m p 2 = o.dono) ∨ (p.dados = [17] ∧ conta m p 0 = o.embrulho) := by
  have hc := (regras o m h).2.2.1 p hp
  unfold conhecida transfere at hc
  simp only [Bool.or_eq_true, Bool.and_eq_true, beq_iff_eq] at hc
  have tira : ∀ x, (x = TOKEN ∨ x = TOKEN22) → x ≠ SISTEMA ∧ x ≠ CALCULO ∧ x ≠ CONTAS ∧ x ≠ PUMP ∧ x ≠ AMM ∧ x ≠ METEORA ∧ x ≠ JUPITER := by
    intro x hx
    rcases hx with hx | hx <;> subst hx <;> decide
  obtain ⟨t1, t2, t3, t4, t5, t6, t7⟩ := tira _ ht
  simp only [t1, t2, t3, t4, t5, t6, t7, false_and, or_false, false_or] at hc
  rcases hc.2 with hc | hc
  · exact Or.inl ⟨hc.1.1.1, hc.1.2, hc.2⟩
  · exact Or.inr hc

/-! Os bytes. Um leitor do formato, e a prova de que ele sempre lê de volta exatamente o que foi escrito. -/

def valor (l : List Nat) : Nat := l.foldl (fun a b => a * 256 + b) 0
def leUm : List Nat → Option (Nat × List Nat)
  | a :: l => some (a, l)
  | [] => none
def leCurto : List Nat → Option (Nat × List Nat)
  | [] => none
  | a :: l => if a < 128 then some (a, l) else match l with
    | b :: r => some (a - 128 + 128 * b, r)
    | [] => none
def leN (k : Nat) (l : List Nat) : Option (List Nat × List Nat) := if l.length < k then none else some (l.take k, l.drop k)
def leEndereco (l : List Nat) : Option (Nat × List Nat) := (leN 32 l).bind fun (a, r) => some (valor a, r)
def leLista (l : List Nat) : Option (List Nat × List Nat) := (leCurto l).bind fun (n, r) => leN n r
def lePasso (l : List Nat) : Option (Passo × List Nat) :=
  (leUm l).bind fun (g, l) => (leLista l).bind fun (c, l) => (leLista l).bind fun (d, l) => some (⟨g, c, d⟩, l)
def leTabela (l : List Nat) : Option (Tabela × List Nat) :=
  (leEndereco l).bind fun (k, l) => (leLista l).bind fun (g, l) => (leLista l).bind fun (e, l) => some (⟨k, g, e⟩, l)
def leVarios {α : Type} (um : List Nat → Option (α × List Nat)) : Nat → List Nat → Option (List α × List Nat)
  | 0, l => some ([], l)
  | k + 1, l => (um l).bind fun (x, l) => (leVarios um k l).bind fun (xs, l) => some (x :: xs, l)
def leConta {α : Type} (um : List Nat → Option (α × List Nat)) (l : List Nat) : Option (List α × List Nat) :=
  (leCurto l).bind fun (n, r) => leVarios um n r
/-- lê uma transação da Solana (formato v0). Sobrou byte, não é ela -/
def leMensagem (l : List Nat) : Option Mensagem :=
  (leUm l).bind fun (v, l) => if v ≠ 128 then none else
  (leUm l).bind fun (a, l) => (leUm l).bind fun (b, l) => (leUm l).bind fun (c, l) =>
  (leConta leEndereco l).bind fun (ks, l) => (leEndereco l).bind fun (h, l) =>
  (leConta lePasso l).bind fun (ps, l) => (leConta leTabela l).bind fun (ts, l) =>
  if l = [] then some ⟨a, b, c, ks, h, ps, ts⟩ else none

theorem leCurto_ok (n : Nat) (r : List Nat) : leCurto (curto n ++ r) = some (n, r) := by
  unfold curto
  cases h : Nat.blt n 128
  · have hn : ¬ n < 128 := by
      intro hlt
      have ht : Nat.blt n 128 = true := by rw [Nat.blt_eq]; exact hlt
      rw [h] at ht
      cases ht
    have h2 : ¬ (n % 128 + 128 < 128) := by omega
    simp [leCurto, h2]
    omega
  · have hn : n < 128 := by simpa [Nat.blt_eq] using h
    simp [leCurto, hn]

theorem leN_ok (l r : List Nat) : leN l.length (l ++ r) = some (l, r) := by
  simp [leN]

theorem leLista_ok (l r : List Nat) : leLista (curto l.length ++ (l ++ r)) = some (l, r) := by
  simp [leLista, leCurto_ok, leN_ok]

theorem valor_cauda (l : List Nat) (b : Nat) : valor (l ++ [b]) = valor l * 256 + b := by
  simp [valor, List.foldl_append]

theorem valor_digitos (k : Nat) : ∀ n, valor ((List.range k).map fun i => n / 256 ^ (k - 1 - i) % 256) = n % 256 ^ k := by
  induction k with
  | zero => intro n; simp [valor, Nat.mod_one]
  | succ k ih =>
    intro n
    have hm : (List.range k).map (fun i => n / 256 ^ (k + 1 - 1 - i) % 256) = (List.range k).map (fun i => n / 256 / 256 ^ (k - 1 - i) % 256) := by
      apply List.map_congr_left
      intro i hi
      have hi := List.mem_range.mp hi
      have he : k + 1 - 1 - i = (k - 1 - i) + 1 := by omega
      rw [he, Nat.pow_succ, Nat.mul_comm, ← Nat.div_div_eq_div_mul]
    rw [List.range_succ, List.map_append, hm, List.map_singleton, valor_cauda, ih (n / 256)]
    have hz : k + 1 - 1 - k = 0 := by omega
    rw [hz, Nat.pow_zero, Nat.div_one, Nat.pow_succ, Nat.mul_comm (256 ^ k) 256, Nat.mod_mul]
    omega

theorem valor_bytes32 (n : Nat) (h : n < NINGUEM) : valor (bytes32 n) = n := by
  have e : bytes32 n = (List.range 32).map fun i => n / 256 ^ (32 - 1 - i) % 256 := rfl
  rw [e, valor_digitos 32 n]
  apply Nat.mod_eq_of_lt
  have : NINGUEM = 256 ^ 32 := by decide
  omega

theorem bytes32_tamanho (n : Nat) : (bytes32 n).length = 32 := by simp [bytes32]

theorem leEndereco_ok (n : Nat) (h : n < NINGUEM) (r : List Nat) : leEndereco (bytes32 n ++ r) = some (n, r) := by
  have := leN_ok (bytes32 n) r
  rw [bytes32_tamanho] at this
  simp [leEndereco, this, valor_bytes32 n h]

theorem lePasso_ok (p : Passo) (r : List Nat) : lePasso (escrevePasso p ++ r) = some (p, r) := by
  simp [lePasso, escrevePasso, leUm, leLista_ok, List.append_assoc]

theorem leTabela_ok (t : Tabela) (h : t.chave < NINGUEM) (r : List Nat) : leTabela (escreveTabela t ++ r) = some (t, r) := by
  simp [leTabela, escreveTabela, leEndereco_ok _ h, leLista_ok, List.append_assoc]

theorem leVarios_ok {α : Type} (um : List Nat → Option (α × List Nat)) (esc : α → List Nat) (xs : List α)
    (h : ∀ x ∈ xs, ∀ r, um (esc x ++ r) = some (x, r)) (r : List Nat) : leVarios um xs.length (xs.flatMap esc ++ r) = some (xs, r) := by
  induction xs with
  | nil => simp [leVarios]
  | cons x xs ih =>
    have hx := h x (List.mem_cons_self ..)
    have hs := ih (fun y hy => h y (List.mem_cons_of_mem _ hy))
    simp [leVarios, List.append_assoc, hx, hs]

theorem leConta_ok {α : Type} (um : List Nat → Option (α × List Nat)) (esc : α → List Nat) (xs : List α)
    (h : ∀ x ∈ xs, ∀ r, um (esc x ++ r) = some (x, r)) (r : List Nat) : leConta um (curto xs.length ++ (xs.flatMap esc ++ r)) = some (xs, r) := by
  simp [leConta, leCurto_ok, leVarios_ok um esc xs h]

/-- Os bytes de uma ordem só podem ser lidos de um jeito: o que foi aprovado é o que foi assinado. -/
theorem so_um_jeito_de_ler (m : Mensagem) (h : cabe m = true) : leMensagem (escreve m) = some m := by
  unfold cabe endereco at h
  simp only [Bool.and_eq_true, List.all_eq_true, Nat.blt_eq] at h
  obtain ⟨⟨⟨⟨⟨_, hk⟩, hb⟩, _⟩, ht⟩, _⟩ := h
  have e1 := fun r => leConta_ok leEndereco bytes32 m.chaves (fun x hx r => leEndereco_ok x (hk x hx) r) r
  have e2 := fun r => leConta_ok lePasso escrevePasso m.passos (fun x _ r => lePasso_ok x r) r
  have e3 := leConta_ok leTabela escreveTabela m.tabelas (fun x hx r => leTabela_ok x (ht x hx).1.1 r) []
  simp only [List.append_nil] at e3
  simp [leMensagem, escreve, leUm, List.append_assoc, e1, e2, e3, leEndereco_ok m.bloco hb]

/-- Se saíram bytes para assinar, eles são a ordem conferida, e nenhuma outra. -/
theorem o_que_se_assina (o : Ordem) (m : Mensagem) (h : paraAssinar o m ≠ []) :
    leMensagem (paraAssinar o m) = some m ∧ aprova o m = true := by
  unfold paraAssinar at h ⊢
  cases hc : (cabe m && aprova o m)
  · simp [hc] at h
  · simp only [Bool.and_eq_true] at hc
    simp [hc.2, so_um_jeito_de_ler m hc.1]

/-! O cofre. -/

/-- Tirar do cofre só tem um destino: a carteira da própria pessoa. Fora isso, o saque só pode pedir cálculo, e gasta no máximo o teto de prioridade. -/
theorem saque_so_volta_para_a_pessoa (dono cofre : Nat) (m : Mensagem) (h : aprovaSaque dono cofre m = true) :
    m.assinam = 1 ∧ quem m 0 = dono ∧ prioridade m ≤ PRESSA
    ∧ ∀ p ∈ m.passos, (p.dados.take 4 = [11, 0, 0, 0] ∧ conta m p 0 = cofre ∧ conta m p 2 = dono) ∨ quem m p.programa = CALCULO := by
  unfold aprovaSaque at h
  simp only [Bool.and_eq_true, beq_iff_eq, List.all_eq_true, Nat.ble_eq] at h
  obtain ⟨⟨⟨⟨⟨⟨h1, _⟩, h3⟩, _⟩, _⟩, h6⟩, h7⟩ := h
  refine ⟨h1, h3, h7, fun p hp => ?_⟩
  have hc := h6 p hp
  unfold passoDeSaque at hc
  simp only [Bool.or_eq_true, Bool.and_eq_true, beq_iff_eq] at hc
  rcases hc with hc | hc
  · exact Or.inl ⟨hc.1.1.1.1.2, hc.1.1.2, hc.2⟩
  · exact Or.inr hc.1

/-- Os bytes do saque também só podem ser lidos como o saque conferido. -/
theorem o_que_se_saca (dono cofre : Nat) (m : Mensagem) (h : paraSacar dono cofre m ≠ []) :
    leMensagem (paraSacar dono cofre m) = some m ∧ aprovaSaque dono cofre m = true := by
  unfold paraSacar at h ⊢
  cases hc : (cabe m && aprovaSaque dono cofre m)
  · simp [hc] at h
  · simp only [Bool.and_eq_true] at hc
    simp [hc.2, so_um_jeito_de_ler m hc.1]

end Tatu
