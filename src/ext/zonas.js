// Onde estao, na pagina do Axiom, os botoes que viram ordem, e o que cada um diz. So le. As marcas sao as do codigo publico deles.
import { leBotao, numero } from '../core/nativo.js'; import { achaMoeda } from './acha.js';
const tem = (n, c) => !!n?.classList?.contains(c); export const txt = (n) => (n?.textContent || '').replace(/\s+/g, ' ').trim(); const soTexto = (n) => tem(n.querySelector('span'), 'text-decreaseHover') || !!n.querySelector('.text-decreaseHover');
export const VALOR = '.touch-callout-none'; export const LINHA = '[data-pulse-token-address]'; export const JANELA = '[data-token-popout]'; const COLUNA = '[data-carry-scroll^="pulse-table-"]'; const CAMPO = '.rounded-t-\\[4px\\]'; const LINHA_BUY = '[data-instant-trade-buy-line]';
// O corpo do Instant Trade das moedas. Previsoes e perpetuos usam a mesma classe, mas nao tem a linha do Buy.
const CORPO = '.buy-click-container'; const pedaco = (c, n) => [...c.children].find((x) => x.contains(n)); const deCompra = (g) => !!g?.querySelector(LINHA_BUY);
// O Axiom troca os nomes internos quando atualiza. Se os de sempre sumiram, acha o painel pelo que ele mostra: botoes de valor com borda verde e rosa, no mesmo painel, com a bomba de gasolina dos dois lados.
const BORDA = '[class*="border-increase"],[class*="border-decrease"]'; const classe = (n) => n.getAttribute?.('class') || ''; const ladoDe = (n) => (/(^|\s)border-increase/.test(classe(n)) ? 'compra' : /(^|\s)border-decrease/.test(classe(n)) ? 'venda' : null);
const deValor = (n) => !!ladoDe(n) && !n.querySelector(BORDA) && /[1-9]/.test(n.textContent) && n.textContent.trim().length < 16; const FORA = `[data-trading-panel],${JANELA},${LINHA}`; let palpite = { r: null, em: 0 };
// Sem limite de largura: o Axiom deixa esticar o painel ate quase a tela toda.
function adivinha() {
  const vale = (r) => r?.isConnected && r.getClientRects().length && [...r.querySelectorAll(BORDA)].filter(deValor).length >= 4; if (Date.now() - palpite.em < 900) return palpite.r?.isConnected ? palpite.r : null; palpite.em = Date.now(); if (vale(palpite.r)) return palpite.r; palpite.r = null;
  for (const b of document.querySelectorAll('[class*="border-increase"]')) { if (!deValor(b) || !leBotao(b.textContent) || b.closest(FORA) || !b.getClientRects().length) continue; let r = b.parentElement; for (let k = 0; r && r !== document.body && k < 9; r = r.parentElement, k += 1) { const L = [...r.querySelectorAll(BORDA)].filter(deValor); if (L.filter((x) => ladoDe(x) === 'venda').length >= 2 && L.filter((x) => ladoDe(x) === 'compra').length >= 2) { if (r.querySelectorAll('i[class*="gas-station"]').length >= 2 && !r.querySelector('[data-trading-panel]')) palpite.r = r; break; } } if (palpite.r) break; }
  return palpite.r;
}
export const corpos = () => { const L = [...document.querySelectorAll(CORPO)].filter((c) => c.querySelector(LINHA_BUY)); if (L.length) return L; const r = adivinha(); return r ? [r] : []; };
const corpoDe = (n) => { const c = n.closest(CORPO); if (c) { if (c.querySelector(LINHA_BUY)) return c; } const r = palpite.r; return r?.isConnected && r.contains(n) ? r : null; }; export const adivinhado = (c) => !!c && c === palpite.r;
export const ehCorpo = (n) => !!n && (n === palpite.r || !!n.matches?.(CORPO)); const daCompra = (raiz, b) => (raiz === palpite.r || !ehCorpo(raiz) ? /(^|\s)border-increase/.test(classe(b)) : deCompra(pedaco(raiz, b)));
// Botoes de valor, na ordem da tela, de um lado. Vale para o Instant Trade e para a janelinha.
const deTodos = (c) => { const L = c === palpite.r ? [] : [...c.querySelectorAll(VALOR)]; return L.length ? L : [...c.querySelectorAll(BORDA)].filter(deValor); }; // pela marca de sempre ou, se ela sumiu, pela aparencia
export const valores = (c, lado) => deTodos(c).filter((b) => daCompra(c, b) === (lado === 'compra'));
// O botao de trocar a unidade do Buy: a setinha que vem antes do primeiro botao de venda.
export function trocaDoBuy(c) { const exata = c?.querySelector(`${LINHA_BUY} i.ri-arrow-left-right-line`)?.closest('button'); if (exata || !c) return exata || null; const v = valores(c, 'venda')[0]; const i = c.querySelector('i[class*="arrow-left-right"]'); const b = i?.closest('button,[role=button],.cursor-pointer'); return b && v && b.compareDocumentPosition(v) & 4 ? b : null; }
// Onde a etiqueta pode entrar, do melhor lugar para o ultimo: o cabecalho com P1, P2 e P3, e a linha do Buy.
export function casas(c) {
  const L = []; for (let p = c.parentElement, i = 0; p && p !== document.body && i < 12; p = p.parentElement, i += 1) {
    const g = p.querySelector('i.ri-settings-3-line'); if (g && !c.contains(g)) { for (let q = g.parentElement; q && p.contains(q); q = q.parentElement) if (q.classList.contains('justify-between')) { L.push(q.firstElementChild); break; } }
    const P = ['P1', 'P3'].map((x) => [...p.querySelectorAll('button,span')].find((n) => txt(n) === x && !c.contains(n))); if (P[0] && P[1]) { let q = P[1].parentElement; while (q && !q.contains(P[0])) q = q.parentElement; if (q) L.push(q); } if (L.length) break;
  }
  const b = [...c.querySelectorAll('span,div')].find((n) => !n.children.length && /^(Buy|Comprar)$/.test(txt(n))); if (b?.parentElement) L.push(b.parentElement); return [...new Set(L.filter(Boolean))];
}
// Um botao que diz um valor que nao sei ler. Vazio ou zero e fileira escondida, nao conta.
export const estranho = (b) => !leValor(b) && /[1-9]/.test(txt(b));
export const leValor = (b) => (b.dataset.ordPct ? { v: Number(b.dataset.ordPct), un: 'pct' } : leBotao(b.textContent));
// "sol-v2:<moeda>", ou "bnb:0x..." nas outras redes.
export function moedaDaJanela(w) { const m = (w?.getAttribute('data-token-popout') || '').match(/^([\w-]+):(.+)$/); return m ? { mint: m[2], rede: !/^sol/.test(m[1]) } : null; }
export const colunaDe = (l) => l?.closest(COLUNA)?.getAttribute('data-carry-scroll').slice(12) || null;
export const linhaNumero = (coluna, i) => document.querySelector(`[data-carry-scroll="pulse-table-${coluna}"] [aria-rowindex="${i + 1}"] ${LINHA}`);
// A boleta so tem ordem a mercado com a primeira aba marcada. Em Limit e Adv. quem cuida e o Axiom.
export function aMercado(p) { const M = [...p.querySelectorAll('.border-b-\\[2px\\].border-textPrimary')]; const m = M.find((x) => x.closest('.border-y')) || M[0]; const b = m?.closest('button'); const L = b ? [...b.parentElement.children].filter((x) => x.tagName === 'BUTTON') : []; return L.length > 1 && L[0] === b; }
export const botaoGrande = (p) => [...p.querySelectorAll('button.rounded-full')].find((b) => tem(b, 'hover:bg-increase/90') || tem(b, 'hover:bg-decrease/90')) || null;
// A linha de slippage e gorjeta da boleta ja vem apertada com TP/SL e protecao. No campo do valor sempre cabe a etiqueta.
export const casaDaBoleta = (p) => campoDaBoleta(p)?.closest(CAMPO) || null;
export const campoDaBoleta = (p) => [...p.querySelectorAll('input')].find((x) => !['checkbox', 'range', 'radio'].includes(x.type) && x.closest(CAMPO)) || null;
export function valorDaBoleta(p) { const i = campoDaBoleta(p); if (!i) return { ruim: true }; const s = String(i.value).trim(); if (!s || Number(s) === 0) return null; const v = numero(s); if (!(v > 0)) return { ruim: true }; const t = txt(i.closest(CAMPO)); return { v, un: t.includes('%') ? 'pct' : t.includes('$') ? 'usd' : 'sol' }; }
const doBotao = (b, onde, raiz, x = {}) => (b.querySelector('input') || b.getAttribute('aria-disabled') === 'true' ? null : { onde, lado: daCompra(raiz, b) ? 'compra' : 'venda', el: b, raiz, ...x, ...(leValor(b) || { ruim: true }) });

export function zona(alvo) {
  const n = alvo instanceof Element ? alvo : alvo?.parentElement; if (!n?.closest) return null;
  // A janelinha de outra moeda flutua por cima de tudo: a moeda e a dela, nunca a da pagina.
  const w = n.closest(JANELA); if (w) { const x = n.closest(VALOR) || n.closest(BORDA); const b = x && w.contains(x) && deTodos(w).includes(x) ? x : null; const m = b && moedaDaJanela(w); return m ? doBotao(b, 'janela', w, m) : null; }
  const c = corpoDe(n); if (!c && n.closest(CORPO)) return null;
  if (c) {
    const so = c === palpite.r; const b = n.closest(so ? BORDA : VALOR); if (b && c.contains(b) && (!so || deValor(b))) return doBotao(b, 'instant', c);
    const s = n.closest('.cursor-pointer,button,[role=button]'); return s && c.contains(s) && (so ? txt(s).length < 24 : !deCompra(pedaco(c, n))) && soTexto(s) && !/\d/.test(txt(s)) ? { onde: 'instant', lado: 'venda', el: s, raiz: c, inicial: true } : null;
  }
  const p = n.closest('[data-trading-panel]');
  if (p) {
    const b = n.closest('button'); if (!b || b.disabled || !p.contains(b)) return null; if (tem(b, 'group') && soTexto(b) && !/\d/.test(txt(b))) return aMercado(p) ? { onde: 'boleta', lado: 'venda', el: b, raiz: p, inicial: true } : null;
    const lado = tem(b, 'hover:bg-increase/90') ? 'compra' : tem(b, 'hover:bg-decrease/90') ? 'venda' : null; if (!lado || !aMercado(p)) return null; const v = valorDaBoleta(p); return v && { onde: 'boleta', lado, el: b, raiz: p, ...v };
  }
  // Compra rapida: a pilula azul, em qualquer lista, e a area inteira do modo ultra do Pulse.
  const l = n.closest(LINHA); const q = n.closest('[data-quick-buy-button]') || (l && n.closest('[data-pulse-qb-face]') && (n.closest('button') || n.closest('.items-end.justify-end.rounded-\\[4px\\]'))); if (!q || q.disabled || q.getAttribute('aria-disabled') === 'true') return null; return daLista(q, l, !!n.closest('[data-pulse-qb-sell]'));
}
export function daLista(q, l, vende = false) { const a = l?.getAttribute('data-pulse-token-address') || q.closest('a[href*="/meme/"]')?.getAttribute('href')?.match(/\/meme\/([1-9A-HJ-NP-Za-km-z]{32,44})/)?.[1]; const v = leBotao(txt(q)); return { onde: 'lista', lado: vende || v?.un === 'pct' ? 'venda' : 'compra', el: q, raiz: l, mint: a || null, rede: /^0x/.test(a || ''), ...(v && a ? v : { ruim: true }) }; }

// Numero escrito com zeros em <sub>: 0.0<sub>3</sub>1 e 0,0001.
const numDe = (n) => { const c = n.cloneNode(true); for (const s of c.querySelectorAll('sub')) s.replaceWith('0'.repeat(Math.max(0, Number(s.textContent) - 1))); const m = c.textContent.replace(/,/g, '').match(/\d*\.?\d+/); return m ? Number(m[0]) : null; };
// Linha de slippage, prioridade e gorjeta de um lado. E o que a pessoa esta vendo, entao vale mais que o guardado.
export function leAjustes(raiz, lado) {
  const G = [...raiz.querySelectorAll('i.ri-gas-station-line')]; const g = !ehCorpo(raiz) ? G[0] : raiz.querySelector('.ax-preset-strategy-line') ? G.find((x) => !!x.closest('.ax-preset-strategy-line') === (lado === 'compra')) : G[lado === 'compra' ? 0 : 1]; if (!g) return null;
  let linha = null; for (let x = g.parentElement, i = 0; x && x !== raiz && i < 5; x = x.parentElement, i += 1) if (x.querySelector('i.ri-coin-line')) { linha ||= x; if (/\d\s?%/.test(txt(x))) { linha = x; break; } } if (!linha) return null; const irmao = (i) => i?.parentElement && numDe(i.parentElement); const slip = txt(linha).match(/^\D*([\d.,]+)\s?%/);
  return { linha, slip: slip ? numero(slip[1]) || null : null, prio: irmao(g), gorjeta: irmao(linha.querySelector('i.ri-coin-line')), moeda: linha.querySelector('i.ri-coin-line')?.parentElement || null, mev: linha.querySelector('[data-sol-mev]')?.dataset.solMev };
}
// Preset da janelinha: "P1", "P2" ou "P3" no seletor dela.
export const presetDaJanela = (w) => { const m = txt(w?.querySelector('[data-popout-presets]')).match(/\b(?:P|S)?([123])\b/); return m ? Number(m[1]) - 1 : null; };
// Menor pedaco da tela que e um PnL: "+0.01 (+2%)".
export function achaPnl(raiz) { const E = /^[+\-−]\$?[\d.,₀-₉]+[KMB]?\s?\([+\-−]?[\d.,]+[KM]?%\)$/; const L = [...raiz.querySelectorAll('span')].filter((s) => E.test(txt(s))); return L.find((s) => tem(s, 'font-medium')) || L[0] || null; }
// Os outros tres numeros da mesma linha: quanto entrou (verde), quanto saiu (rosa) e quanto vale (cinza). Sobe ate achar os tres juntos, e nao passa do painel.
export function outrosDoPnl(s, raiz) {
  const de = (l, c) => [...l.querySelectorAll(`span.${c}`)].find((x) => x !== s && !s.contains(x) && !x.contains(s) && /\d/.test(txt(x)) && /^\$?[\d.,₀-₉]+[KMB]?$/.test(txt(x)));
  for (let l = s.parentElement, i = 0; l && i < 7; l = l.parentElement, i += 1) { const r = { entrou: de(l, 'text-increase'), saiu: de(l, 'text-decrease'), vale: de(l, 'text-textSecondary') }; if (r.entrou && r.saiu && r.vale) return r; if (l === raiz) break; } return null;
}

// So a forma do painel, para consertar quando o Axiom muda: nomes de pecas, classes e atributos. Numero vira 9, texto que nao e da interface vira x, e valor de atributo nao vai.
const DELES = /^(buy|sell|init\.?|p[1-3]|sol|usd|usdc|market|limit|adv\.?|tp\/sl|off|on|mbp|amount|bought|sold|holding|pnl|fee|0%|1%|tatu|practice|%|\$)$/i;
export function forma(raiz, max = 420) { const cx = raiz.getBoundingClientRect(); const acima = []; for (let p = raiz.parentElement; p && p !== document.body; p = p.parentElement) for (const a of p.attributes) if (/^data-/.test(a.name)) acima.push(a.name); let n = 0; const anda = (e, d) => { if (n >= max || d > 18) return ''; n += 1; const A = [...e.attributes].map((a) => a.name).filter((a) => /^(data-|role|aria-|type)/.test(a)); let t = ''; for (const f of e.childNodes) if (f.nodeType === 3 && f.nodeValue.trim()) t += ` "${f.nodeValue.trim().split(/\s+/).map((w) => (DELES.test(w) ? w : /^[\d.,$%₀-₉+\-−()KMB]+$/.test(w) ? w.replace(/\d/g, '9') : 'x')).join(' ').slice(0, 40)}"`; const F = [...e.children].map((f) => anda(f, d + 1)).filter(Boolean).join(''); return `${d ? '' : `(${Math.round(cx.width)}x${Math.round(cx.height)} em ${innerWidth}x${innerHeight}, dentro de ${acima.join(' ') || 'nada'})`}<${e.tagName.toLowerCase()} ${classe(e).replace(/\s+/g, ' ').trim().slice(0, 260)}${A.length ? ` [${A.join(' ')}]` : ''}>${t}${F}</>`; }; return anda(raiz, 0); }
// ---- Os mesmos nomes que zonasgmgn.js tem, para a trava ser uma so nos dois terminais.
export const boletas = () => [...document.querySelectorAll('[data-trading-panel]')].filter((p) => botaoGrande(p) && aMercado(p)); export const janelas = () => [...document.querySelectorAll(JANELA)]; export const casaDaJanela = (w) => w.querySelector('i.ri-keyboard-box-line')?.closest('.flex-wrap') || null; export const nomeDaLinha = (l) => txt(l?.querySelector('.truncate.font-medium'));
export const moedaSob = (n) => { const w = n.closest?.(JANELA); return w ? moedaDaJanela(w)?.mint : n.closest?.(LINHA)?.getAttribute('data-pulse-token-address') || (n.closest?.('.buy-click-container,[data-trading-panel]') ? achaMoeda(location.pathname) : null); };
export const pista = () => [...document.querySelectorAll('span,button')].find((x) => !x.children.length && /^Sell Init\.?$/.test(x.textContent.trim()) && x.getClientRects().length && !x.closest(`[data-trading-panel],[data-ord-fila],${JANELA}`)) || null;
export const quantas = () => null; export const presetAceso = () => null; export const porUnidade = () => false; export const poeNa = (casa, n) => casa.append(n); export const estilo = () => '';
