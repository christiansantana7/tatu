// Na GMGN, descreve o painel de ordem dela, para o encaixe do Tatu nos botoes ser feito pelo que a tela mostra de verdade.
// SO A COPIA DO DONO manda: antes de olhar qualquer coisa, pergunta ao fundo; nas outras copias a resposta e nao e este arquivo nao faz mais nada.
// O que vai: o nome de cada peca (os que a propria GMGN poe na pagina), palavras de botao de uma lista curta, numero trocado por 9 e todo o resto trocado por x.
// Nao vai valor, saldo, nome de moeda nem endereco.
const DELA = /^(buy|sell|amount|auto|max|market|limit|instant|trade|quick|one-?click|p[1-3]|sol|okb|bnb|eth|usdc|usdt|usd|connect|telegram|log|in|sign|up|balance|slippage|gas|fee|tip|priority|anti-?mev|mev|on|off|holding|sold|bought|pnl|%|\$)$/i;
const ATRIBUTOS = ['data-sentry-component', 'data-testid', 'data-chain', 'role', 'type', 'inputmode', 'disabled', 'aria-selected', 'aria-checked', 'aria-pressed', 'aria-disabled', 'data-state', 'data-active'];
const CLASSE = /^(cursor-pointer|cursor-not-allowed|active|selected|disabled|BuyButton-continer|pi-tabs-tab-active)$|^(bg|text|border)-(increase|decrease|green|red|btn)/;
const ENDERECO = /^(0x[0-9a-fA-F]{6,}|[1-9A-HJ-NP-Za-km-z]{30,})$/; const NOME_DE_PECA = /^[A-Za-z][A-Za-z0-9_-]{0,39}$/;
export const ehDeBotao = (w) => DELA.test(w);
const seguro = (v) => NOME_DE_PECA.test(v) && !ENDERECO.test(v);
// cada palavra: fica se for de botao; numero vira um 9 so (o tamanho do numero nao importa e mudaria a forma a toda hora); o resto vira x
export const mascara = (s) => s.trim().split(/\s+/).map((w) => (DELA.test(w) ? w : /^[\d.,$%+\-−()KMB≈<>]+$/.test(w) && /\d/.test(w) ? w.replace(/[\d.,]+/g, '9') : 'x')).join(' ').replace(/(x )+x/g, 'x').slice(0, 48);
export function descreve(raiz, max = 700) { let n = 0;
  const anda = (e, d) => { if (n >= max || d > 30) return ''; const tag = e.tagName.toLowerCase(); if (['svg', 'canvas', 'iframe', 'img', 'style', 'script', 'video'].includes(tag)) return ''; const r = e.getBoundingClientRect(); if (!r.width && !r.height) return ''; n += 1;
    const A = ATRIBUTOS.filter((a) => e.hasAttribute(a)).map((a) => { const v = e.getAttribute(a) || ''; return `${a.replace('data-sentry-component', 'c').replace('data-testid', 't').replace('data-', '')}=${v === '' ? '1' : seguro(v) ? v : 'x'}`; });
    const C = typeof e.className === 'string' ? e.className.split(/\s+/).filter((c) => CLASSE.test(c)).slice(0, 5) : [];
    let t = ''; for (const f of e.childNodes) if (f.nodeType === 3 && f.nodeValue.trim()) t += ` "${mascara(f.nodeValue)}"`; if (tag === 'input') t += ` v="${e.value ? mascara(e.value) : ''}"`;
    let F = ''; for (const f of e.children) F += anda(f, d + 1); const util = A.length || C.length || t || tag === 'button' || tag === 'input' || tag === 'a';
    return util ? `<${tag}${A.length ? ` ${A.join(' ')}` : ''}${C.length ? ` .${C.join('.')}` : ''}${t}>${F}</>` : F; };
  const cx = raiz.getBoundingClientRect(); return `(${Math.round(cx.width)}x${Math.round(cx.height)} em ${innerWidth}x${innerHeight})${anda(raiz, 0)}`; }
// as partes da tela que interessam: o painel de ordem, um cartao de lista com compra rapida, a janela de um clique e a posicao
export function partes(doc = document) { const R = {}; const bs = doc.querySelector('[data-sentry-component="BuySell"]'); if (bs) { let p = bs; for (let i = 0; p && i < 14 && !p.querySelector('[data-sentry-component="Types"]'); i += 1) p = p.parentElement; if (p && p !== doc.body && p !== doc.documentElement) R.painel = p; }
  const qb = doc.querySelector('[data-testid="quickbuy"], [data-testid="ranking-buy-action"], [data-sentry-component="RankingBuyAction"]'); const cartao = qb?.closest('[data-testid="ranking-token-card"], [data-testid="trench-token-card"]'); if (cartao) R.cartao = cartao;
  const um = doc.querySelector('[data-sentry-component="OneClickTrade"]'); if (um) R.umclique = um; const pos = doc.querySelector('[data-sentry-component="PositionView"]'); if (pos) R.posicao = pos; return R; }
export const redeDaGmgn = (doc = document) => { const v = doc.querySelector('[data-testid="chain-switch-current"]')?.getAttribute('data-chain') || ''; return seguro(v) ? v : ''; };
export function olhaGmgn(pede, { primeira = 6000, cada = 15000, teto = 8, folga = 60000 } = {}) { if (!/(^|\.)gmgn\.ai$/.test(location.hostname)) return;
  const mandado = new Map(); let parou = false; let total = 0; let dono = null;
  const volta = async () => { if (parou || document.hidden || !chrome.runtime?.id) return; if (dono === null) { dono = (await pede({ tipo: 'forma', como: 'gmgn' }))?.recebi === true; if (!dono) { parou = true; return; } }
    const rede = redeDaGmgn(); for (const [nome, raiz] of Object.entries(partes())) { const k = `${nome} ${rede}`; const mapa = descreve(raiz); const antes = mandado.get(k); if (antes && (antes.mapa === mapa || Date.now() - antes.em < folga)) continue; if (total >= teto) { parou = true; return; }
      mandado.set(k, { mapa, em: Date.now() }); total += 1; await pede({ tipo: 'forma', como: `gmgn ${k}`, etiqueta: location.pathname.split('/').slice(1, 3).join('/').replace(/[^a-z/_-]/gi, '').slice(0, 24), mapa }); } };
  setTimeout(volta, primeira); setInterval(volta, cada); }
