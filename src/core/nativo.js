// O que os botoes e as configuracoes do Axiom dizem, em numeros nossos. Sem pagina, para dar para testar sozinho.
// Medido em 28/12/2026: chegar um bloco antes vale 0,35% da ordem. Pagar mais que isso e prejuizo certo.
export const POR_BLOCO = 0.0035; export const MENOR_ENVIO = 0.0002;
// Prioridade e gorjeta somadas, em SOL. O que a pessoa pos no preset e o teto: em ordem pequena paga menos, em ordem grande chega ate ele.
export function envioDaOrdem(valor, teto, modo = 'tamanho') { const t = Math.max(MENOR_ENVIO, Number(teto) || 0); return Number((modo === 'preset' ? t : Math.max(MENOR_ENVIO, Math.min(t, (Number(valor) || 0) * POR_BLOCO))).toFixed(6)); }

// So aceita numero escrito do jeito do Axiom. "0,1" nao e mil nem um: melhor recusar do que comprar dez vezes mais.
export const numero = (s) => { const t = String(s).trim(); return /^\d{1,3}(,\d{3})+(\.\d+)?$/.test(t) ? Number(t.replace(/,/g, '')) : /^(\d+\.?\d*|\.\d+)$/.test(t) ? Number(t) : NaN; };
// Texto de um botao de ordem: "0.1", "$10", "25%", "Sell 100%", "0.1 SOL". Qualquer outra coisa nao e botao de valor.
export function leBotao(txt) { const m = String(txt).replace(/\s+/g, ' ').trim().match(/^[^\d$.]*(\$)?\s?(\d[\d,]*\.?\d*|\.\d+)\s?(%|SOL)?$/i); if (!m) return null; const v = numero(m[2]); return v > 0 && Number.isFinite(v) ? { v, un: m[3] === '%' ? 'pct' : m[1] ? 'usd' : 'sol' } : null; }

// Compra em % do saldo: a primeira fileira e as que aparecem quando a pessoa aumenta o painel.
export const PARTES = [10, 25, 50, 100, 5, 15, 35, 75, 20, 30, 40, 60];

// Numero no jeito do Axiom: 0.058, 1.24, 0.0₄6, 12.3K.
const SUB = '₀₁₂₃₄₅₆₇₈₉'; const limpo = (s) => (s.includes('.') ? s.replace(/\.?0+$/, '') : s);
export function numAx(v, casas = 4) {
  const a = Math.abs(Number(v)); if (!Number.isFinite(a) || a < 1e-12) return '0'; if (a >= 1e9) return `${limpo((a / 1e9).toFixed(2))}B`; if (a >= 1e6) return `${limpo((a / 1e6).toFixed(2))}M`; if (a >= 1e4) return `${limpo((a / 1e3).toFixed(1))}K`;
  if (a >= 1) return limpo(a.toFixed(Math.max(0, casas - 1 - Math.floor(Math.log10(a))))); const zeros = -Math.floor(Math.log10(a)) - 1; if (zeros < 2) return limpo(a.toFixed(casas)); let m = Math.round(a * 10 ** (zeros + 2)); let z = zeros; if (m >= 100) { m = 10; z -= 1; } return z < 2 ? limpo(a.toFixed(casas)) : `0.0${[...String(z)].map((d) => SUB[d]).join('')}${limpo(`${m / 10}`.replace('.', ''))}`;
}
export const pctAx = (v) => { const a = Math.abs(v); return limpo(a.toFixed(a < 10 ? 1 : 0)); };

const CHAVES = ['preset1', 'preset2', 'preset3']; const DE_COLUNA = { newPairs: 'newPairsPresetKey', finalStretch: 'finalStretchPresetKey', migrated: 'migratedPresetKey' };
// Le so o que precisa das configuracoes que o Axiom guarda no navegador. Nada daqui e chave de carteira: das carteiras, so o endereco das marcadas.
export function leAxiom(pega) {
  const s = pega('settings') || {}; const todas = pega('allSolWallets'); const ender = (x) => (typeof x === 'string' ? x : x?.walletAddress); const END = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
  // As marcadas, sem as arquivadas. Quem tem uma carteira so pode nunca ter escolhido: ai e ela.
  const guardadas = Array.isArray(todas) ? todas : []; const fora = new Set(guardadas.filter((x) => x?.isArchived).map(ender)); const limpas = (L) => [...new Set(L.map(ender).filter((x) => END.test(x || '') && !fora.has(x)))]; const unicas = limpas(guardadas);
  const marcadas = (W) => { const L = Array.isArray(W) ? limpas(W) : null; return L?.length ? L : unicas.length === 1 ? unicas : L; };
  const v = pega('solV2Settings') || {}; const P = v.presets && typeof v.presets === 'object' ? v.presets : {}; const op = (k) => P[k] ?? s[k]; const Q = Array.isArray(s.solQuickSets) ? s.solQuickSets.map(String) : null; // o maior dos quatro botoes a vista, so se a pessoa escolheu os valores dela
  const maior = Q && Q.join() !== '0.01,0.1,1,10,.25,.5,2,5' && s.solBuyAmountUnit !== 'usd' ? Math.max(0, ...Q.slice(0, 4).map(Number).filter((x) => x > 0)) || null : null; const W = pega('selectedSolWallets'); const presets = op('solPresets') || {};
  const chave = (k) => (CHAVES.includes(op(k)) ? op(k) : 'preset1'); const L = (x, padrao) => (Array.isArray(x) ? x.map(String) : padrao);
  /* mev: 0 Off, 1 Reduced, 2 Secure, como o Axiom le as duas bandeiras */ const de = (k) => { const p = presets[k] || {}; const lado = (q) => ({ slip: Number(q?.slippage) || null, teto: (Number(q?.priorityFeeSol) || 0) + (Number(q?.bribeFeeSol) || 0), mev: q?.mevProtection === true ? (q?.enhancedMevProtection === true ? 2 : 1) : 0, turbo: k === 'preset3' }); return { compra: lado(p.buy), venda: lado(p.sell) }; };
  // Ajustes de quem opera com varias: quanto cada parte varia, de que carteira sai a venda em SOL, e atraso entre elas.
  const num = (k, d) => { const x = pega(k); return x === null || x === undefined || x === '' || !Number.isFinite(Number(x)) ? d : Number(x); };
  return { carteiras: marcadas(W), variacao: Math.max(0, Math.min(100, num('buyVariance', 10))), vendaModo: pega('sell-distribution-mode') || 'fullstack', vendaVaria: Math.max(0, Math.min(100, num('sellVariance', 0))), rodizio: pega('quickBuyRotationBadgeVisible') === true && pega('quickBuyGroupRotationEnabledByChain')?.sol === true, atrasoVenda: pega('sellDelayOn') !== false && num('sellDelayMultiWallet', 0) > 0, maior, rapido: pega('experimentalSettings')?.disableRapidTransactions !== true,
    aceso: de(chave('currentSolPresetKey')), presets: CHAVES.map(de), coluna: Object.fromEntries(Object.entries(DE_COLUNA).map(([n, k]) => [n, de(chave(k))])),
    tpsl: s.useTradingStrategies === true && (s.tradingStrategies || []).length > 0, tpslPulse: s.useTradingStrategies === true && s.pulseQuickBuyTradingStrategies === true && (s.tradingStrategies || []).length > 0, atraso: !['off', null, undefined, ''].includes(pega('buy-delay-mode')), dolar: s.solBuyAmountUnit === 'usd', usdc: pega('usdcModeTrading') === true,
    valores: { compra: (Array.isArray(s.solBuyAmountUnit === 'usd' ? s.solUsdQuickSets : s.solQuickSets) ? (s.solBuyAmountUnit === 'usd' ? s.solUsdQuickSets : s.solQuickSets) : s.solBuyAmountUnit === 'usd' ? [10, 25, 50, 100] : [0.01, 0.1, 1, 10]).map(Number), venda: (Array.isArray(s.percentageQuickSets) ? s.percentageQuickSets : [10, 25, 50, 100]).map(Number) },
    // Pulse: espaco (ou a tecla escolhida) segurado, mais Shift, Ctrl ou Alt e o numero da linha.
    pulse: s.pulseKeybindsEnabled === true ? { pausa: typeof s.pulsePauseKey === 'string' ? s.pulsePauseKey : ' ', teclas: L(s.pulseQuickBuyKeysV1?.keys, ['1', '2', '3', '4', '5', '6', '7', '8', '9', '0']), colunas: { newPairs: s.pulseQuickBuyKeysV1?.newPairsModifierKey || 'Shift', finalStretch: s.pulseQuickBuyKeysV1?.finalStretchModifierKey || 'Ctrl', migrated: s.pulseQuickBuyKeysV1?.migratedModifierKey || 'Alt' } } : null,
    teclado: s.keyboardMode === true, teclas: { compra: L(s.instantTradeBuyKeys, ['KeyQ', 'KeyW', 'KeyE', 'KeyR']), venda: L(s.instantTradeSellKeys, ['KeyA', 'KeyS', 'KeyD', 'KeyF']), inicial: typeof s.instantTradeSellInitialsKey === 'string' && s.instantTradeSellInitialsKey ? s.instantTradeSellInitialsKey : 'KeyG' } };
}

// Quanto sobra no bolso se vender tudo agora. gasto e recebido vem da rede, com taxa, gorjeta e aluguel da conta dentro; o aluguel volta quando a conta fecha.
// n: de quantas carteiras sai a venda. Cada uma paga o seu envio.
export function contaBolso({ gasto, recebido, aluguel = 0 }, vale, teto, modo, n = 1, bps = 0) { if (!(gasto > 0) || !Number.isFinite(vale)) return null; const envio = n * envioDaOrdem(vale / n, teto, modo) + (vale * bps) / 10000; const volta = recebido + vale - envio + aluguel; const base = gasto - aluguel; const pnl = volta - gasto; return { gasto: base, recebido, envio, cai: vale - envio, pnl, pct: base > 0 ? (pnl / base) * 100 : 0 }; }
