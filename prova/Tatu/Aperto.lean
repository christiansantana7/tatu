/-!
O aperto no Buy ou no Sell do Axiom. JS: `guarda` e `tecla` em `src/ext/noaxiom.js` só contam o que viram na página e obedecem `julga`.
O Axiom manda a ordem no apertar, ou no soltar se a pessoa desligou o modo rápido. Então quem decide é o primeiro toque, e a decisão vale para o aperto inteiro.
Até a 1.27.0 o aperto anterior ficava na memória por 3 segundos: quem apertava, escorregava para fora do botão e apertava de novo perdia o segundo aperto, sem aviso.
-/
namespace Tatu

/-- de quem é o aperto em curso. `pendente`: a nossa ordem ainda vai sair, no soltar -/
structure Aperto where
  nosso : Bool
  deles : Bool
  pendente : Bool

/-- o que a página mostrou neste instante -/
structure Toque where
  /-- começou um aperto novo -/
  aperta : Bool
  /-- o clique que fecha o aperto -/
  clique : Bool
  /-- clique sem mouse nem dedo: Enter num botão em foco -/
  solto : Bool
  /-- no mesmo botão em que o aperto começou -/
  dentro : Bool
  /-- em cima de um botão de ordem -/
  botao : Bool
  /-- a nossa ordem não pode sair agora: cofre trancado, moeda sem rota, servidor fora -/
  impedida : Bool
  /-- a etiqueta dizia que a ordem seria nossa -/
  prometida : Bool
  /-- o Axiom está mandando a ordem no apertar -/
  rapido : Bool

/-- `segura`: o Axiom não vê este toque. `manda`: a nossa ordem sai agora. `avisa`: a pessoa fica sabendo que mudou bem na hora -/
structure Decisao where
  segura : Bool
  manda : Bool
  avisa : Bool
  fica : Aperto

/-- nenhum aperto em curso -/
def livre : Aperto := ⟨false, false, false⟩

/-- o que fazer com cada toque. O aperto novo esquece o anterior; depois dele, o dono não muda até o clique -/
def julga (s : Aperto) (t : Toque) : Decisao :=
  if t.aperta then
    if t.botao && !t.impedida then ⟨true, t.rapido, false, ⟨true, false, !t.rapido⟩⟩
    else if t.botao && t.prometida then ⟨true, false, true, ⟨true, false, false⟩⟩
    else ⟨false, false, false, ⟨false, true, false⟩⟩
  else if t.clique then
    if s.nosso && !t.solto && (t.dentro || !s.pendente) then ⟨t.dentro || t.botao, s.pendente, false, livre⟩
    else if s.deles && !t.solto then ⟨false, false, false, livre⟩
    else if t.botao && !t.impedida then ⟨true, !t.rapido || (s.pendente && !t.solto), false, livre⟩
    else if t.botao && t.prometida then ⟨true, false, true, livre⟩
    else ⟨false, false, false, livre⟩
  else ⟨s.nosso && t.dentro, false, false, s⟩

/-! O que aconteceu ao longo de uma fila de toques. -/

/-- quantas ordens nossas saíram -/
def nossas (s : Aperto) : List Toque → Nat
  | [] => 0
  | t :: ts => (if (julga s t).manda then 1 else 0) + nossas (julga s t).fica ts

/-- o Axiom só consegue mandar ordem se um apertar passar por nós, ou um clique em cima de um botão -/
def axiomRecebe (s : Aperto) : List Toque → Bool
  | [] => false
  | t :: ts => (!(julga s t).segura && (t.aperta || (t.clique && (t.botao || t.dentro)))) || axiomRecebe (julga s t).fica ts

def avisamos (s : Aperto) : List Toque → Bool
  | [] => false
  | t :: ts => (julga s t).avisa || avisamos (julga s t).fica ts

/-- o que vem entre o apertar e o clique: mover, soltar, repetir -/
def Meio (L : List Toque) : Prop := ∀ t ∈ L, t.aperta = false ∧ t.clique = false
/-- o clique de um aperto de mouse ou dedo -/
def Fecha (c : Toque) : Prop := c.aperta = false ∧ c.clique = true ∧ c.solto = false

theorem julga_meio (s : Aperto) (t : Toque) (h : t.aperta = false ∧ t.clique = false) :
    julga s t = ⟨s.nosso && t.dentro, false, false, s⟩ := by
  simp [julga, h.1, h.2]

theorem pula_meio (s : Aperto) (meio fim : List Toque) (h : Meio meio) :
    nossas s (meio ++ fim) = nossas s fim ∧ axiomRecebe s (meio ++ fim) = axiomRecebe s fim ∧ avisamos s (meio ++ fim) = avisamos s fim := by
  induction meio with
  | nil => exact ⟨rfl, rfl, rfl⟩
  | cons t ts ih =>
    have ht := h t (List.mem_cons_self ..)
    have hs := ih (fun x hx => h x (List.mem_cons_of_mem _ hx))
    simp [nossas, axiomRecebe, avisamos, julga_meio s t ht, ht.1, ht.2, hs.1, hs.2.1, hs.2.2]

/-- Um aperto nunca manda as duas ordens, e a nossa nunca sai duas vezes. Vale para qualquer coisa que aconteça no meio, por quanto tempo durar. -/
theorem nunca_as_duas (s : Aperto) (a : Toque) (meio fim : List Toque) (ha : a.aperta = true) (hm : Meio meio)
    (hf : fim = [] ∨ ∃ c, fim = [c] ∧ Fecha c) :
    nossas s (a :: (meio ++ fim)) + (if axiomRecebe s (a :: (meio ++ fim)) then 1 else 0) ≤ 1 := by
  have h := pula_meio (julga s a).fica meio fim hm
  simp only [nossas, axiomRecebe, h.1, h.2.1]
  obtain ⟨a1, a2, a3, a4, a5, a6, a7, a8⟩ := a
  simp only at ha
  subst ha
  rcases hf with hf | ⟨c, hf, hc⟩
  · subst hf
    cases a5 <;> cases a6 <;> cases a7 <;> cases a8 <;> simp [julga, nossas, axiomRecebe]
  · subst hf
    obtain ⟨c1, c2, c3, c4, c5, c6, c7, c8⟩ := c
    obtain ⟨h1, h2, h3⟩ := hc
    simp only at h1 h2 h3
    subst h1 h2 h3
    cases a5 <;> cases a6 <;> cases a7 <;> cases a8 <;> cases c4 <;> cases c5 <;> simp [julga, nossas, axiomRecebe, livre] <;>
      cases c6 <;> cases c7 <;> cases c8 <;> simp

/-- Um aperto completo num botão de ordem nunca some calado: sai a nossa, ou o Axiom recebe, ou a pessoa é avisada. -/
theorem nunca_calado (s : Aperto) (a c : Toque) (meio : List Toque) (ha : a.aperta = true) (hb : a.botao = true) (hm : Meio meio)
    (hc : Fecha c) (hd : c.dentro = true) :
    nossas s (a :: (meio ++ [c])) = 1 ∨ axiomRecebe s (a :: (meio ++ [c])) = true ∨ avisamos s (a :: (meio ++ [c])) = true := by
  have h := pula_meio (julga s a).fica meio [c] hm
  simp only [nossas, axiomRecebe, avisamos, h.1, h.2.1, h.2.2]
  obtain ⟨a1, a2, a3, a4, a5, a6, a7, a8⟩ := a
  obtain ⟨c1, c2, c3, c4, c5, c6, c7, c8⟩ := c
  obtain ⟨h1, h2, h3⟩ := hc
  simp only at ha hb h1 h2 h3 hd
  subst ha hb h1 h2 h3 hd
  cases a6 <;> cases a7 <;> cases a8 <;> simp [julga]

/-- Aperto novo não depende do anterior. Era isto que faltava até a 1.27.0. -/
theorem aperto_novo_esquece (s s' : Aperto) (a : Toque) (h : a.aperta = true) : julga s a = julga s' a := by
  simp [julga, h]

/-- Sempre que a nossa ordem sai, o Axiom não vê aquele toque. Vale também para o Enter num botão. -/
theorem manda_segurando (s : Aperto) (t : Toque) (h : (julga s t).manda = true) : (julga s t).segura = true := by
  unfold julga at h ⊢
  repeat' split
  all_goals simp_all
  all_goals (cases hd : t.dentro <;> simp_all)

/-- como era até a 1.27.0: o que caísse no botão do aperto anterior era engolido, até um aperto novo -/
def julgaAntigo (s : Aperto) (t : Toque) : Decisao :=
  if s.nosso && t.dentro then ⟨true, t.clique && s.pendente, false, if t.clique then livre else s⟩ else julga s t

/-- O caso medido em 31/12/2026: a ordem podia sair, e o aperto sumia sem ordem e sem aviso. -/
theorem o_antigo_engolia : ∃ (s : Aperto) (a : Toque), a.aperta = true ∧ a.botao = true ∧ a.impedida = false ∧ a.rapido = true ∧
    (julgaAntigo s a).segura = true ∧ (julgaAntigo s a).manda = false ∧ (julgaAntigo s a).avisa = false :=
  ⟨⟨true, false, false⟩, ⟨true, false, false, true, true, false, true, true⟩, rfl, rfl, rfl, rfl, rfl, rfl, rfl⟩

end Tatu
