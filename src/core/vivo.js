// Contas que alguem esta olhando agora, sempre no ultimo estado. A rede avisa cada mudanca (accountSubscribe, processed) e a leitura sai da memoria, sem ir e voltar. Quem pediu para esperar acorda na hora.
// pedido de 29/12/2026.
// Dinheiro de verdade passa por aqui, entao a memoria so vale com prova de vida: o relogio de blocos do mesmo fio. Se ele para, ou se uma conferencia mostra diferenca, a leitura volta a ser a de sempre.
import { bytes, u64de } from './bytes.js';
const SILENCIO = 1600; const SOLTA = 25000; const CONFERE = 5000; const TETO = 900;
// Quanto do par ha no mercado: o cofre dele, ou a reserva da curva. Subiu, alguem comprou; desceu, alguem vendeu.
const FICHAS = new Set(['TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA', 'TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb']); export const quantoTem = (a) => { if (!a) return null; const b = bytes(a.data[0]); return FICHAS.has(a.owner) && b.length >= 165 ? u64de(b, 64) : a.owner === '6EF8rrecthR5Dkzon8Nwu78hRvfCKubJ14M5uBEwF6P' && b.length >= 49 ? u64de(b, 16) : null; };
// porS: quantas assinaturas por segundo. A chave do servidor aceita 70 de uma vez; o link de cada pessoa aceita 3 por segundo em cada fio, em ordem. Nele, mandar de monte faria a moeda nova esperar os donos da moeda velha.
export function criaVivo(url, { le, W = globalThis.WebSocket, relogio = true, porS = 40, junta = 250, diz = () => {}, valor = () => null } = {}) {
  let ws = null; let n = 0; let quedas = 0; let slot = 0; let slotEm = 0; let bate; let versao = Date.now(); /* cresce sempre, tambem depois de reiniciar */ const M = new Map(); const porId = new Map(); const porSub = new Map(); const espera = new Set(); const conta = { avisos: 0, erradas: 0, quedas: 0 };
  const aberto = () => ws?.readyState === 1; const sao = () => aberto() && slot > 0 && Date.now() - slotEm < SILENCIO; const manda = (method, params) => { const id = ++n; ws.send(JSON.stringify({ jsonrpc: '2.0', id, method, params })); return id; };
  const limpa = (v) => (!v || v.lamports === 0 ? null : { owner: v.owner, lamports: v.lamports, data: v.data });
  const recusou = new Map(); const antes = []; const resto = []; let anda = null; // 40 assinaturas por segundo, a pagina antes dos donos
  const lento = porS < 10; const fora = []; const passo = () => { let e = antes.shift() ?? resto.shift(); while (lento && e !== undefined && Date.now() - (M.get(e)?.uso || 0) > 6000) { M.delete(e); e = antes.shift() ?? resto.shift(); } if (e === undefined) { const s = fora.shift(); if (s !== undefined && aberto()) { manda('accountUnsubscribe', [s]); return; } clearInterval(anda); anda = null; return; } const x = M.get(e); if (!x || !aberto() || x.pediu) return; x.pediu = true; porId.set(manda('accountSubscribe', [e, { encoding: 'base64', commitment: 'processed' }]), e); };
  const assina = (e, calma = false) => { const x = M.get(e); if (!x || !aberto()) return; x.sub = null; x.certa = false; x.pediu = false; (calma ? resto : antes).push(e); liga(); }; const liga = () => { if (anda) return; for (let i = 0; i < (lento ? 2 : 12) && antes.length; i += 1) passo(); anda = setInterval(passo, 1000 / porS); anda.unref?.(); };
  function guarda(e, a, s) { const x = M.get(e); if (!x || (x.slot !== undefined && s < x.slot)) return false; const mudou = x.slot !== undefined && (a?.data[0] !== x.a?.data[0] || a?.lamports !== x.a?.lamports || a?.owner !== x.a?.owner); const q = mudou || x.slot === undefined ? valor(a) : x.q; if (mudou && x.certa && q !== null && x.q !== null && q !== x.q) { x.h.push([Date.now(), q > x.q ? 1 : -1]); if (x.h.length > 60) x.h.shift(); } x.q = q; x.a = a; x.slot = s; if (mudou) { x.v = ++versao; x.em = Date.now(); for (const f of [...espera]) if (f.quem.has(e)) f.acorda(); } return mudou; }
  // Junta por 250 ms, e nao mais por 20: com 30 pessoas saia uma consulta por conta e a rede travava (simulado em carga/, 30/12/2026). Quem chega com a rede calma segue lendo em 20 ms.
  // Primeiro estado: le uma vez depois que a assinatura vale. Aviso que chegar antes, de bloco mais novo, ganha.
  let fila = null; let leuEm = 0; function firma(e) { if (!fila) { fila = new Set(); setTimeout(async () => { const L = [...fila]; fila = null; leuEm = Date.now(); for (let i = 0; i < L.length; i += 100) { const q = L.slice(i, i + 100); try { const r = await le(q); q.forEach((k, j) => { const x = M.get(k); if (!x) return; guarda(k, limpa(r.contas[j]), r.slot); if (x.sub !== null && !x.certa) x.desde = Date.now(); x.certa = x.sub !== null; }); } catch { q.forEach((k) => M.delete(k)); } } }, Math.max(20, leuEm + junta - Date.now())); } fila.add(e); }
  function abre() {
    clearInterval(bate); let deste; try { deste = new W(url); } catch { setTimeout(abre, 2000).unref?.(); return; } ws = deste;
    deste.onopen = () => { if (ws !== deste) return; slotEm = Date.now(); /* fio novo comeca a contar de agora: com a hora do fio velho, ele caia de novo na hora, sem parar */ if (relogio) manda('slotSubscribe', []); antes.length = 0; resto.length = 0; fora.length = 0; for (const [e, x] of M) assina(e, x.calma); bate = setInterval(() => { if (aberto()) manda('ping', []); }, 30000); bate.unref?.(); };
    deste.onmessage = (ev) => {
      let j; try { j = JSON.parse(ev.data); } catch { return; }
      if (j.method === 'slotNotification') { const s = j.params.result.slot; if (s > slot) { slot = s; slotEm = Date.now(); } quedas = 0; return; }
      if (j.method === 'accountNotification') { const e = porSub.get(j.params.subscription); conta.avisos += 1; if (e) { const r = j.params.result; if (r.context.slot > slot) { slot = r.context.slot; slotEm = Date.now(); } guarda(e, limpa(r.value), r.context.slot); } return; }
      const e = porId.get(j.id); if (e === undefined) return; porId.delete(j.id); const x = M.get(e); if (typeof j.result !== 'number') { M.delete(e); recusou.set(e, Date.now()); conta.recusadas = (conta.recusadas || 0) + 1; return; } if (!x) { manda('accountUnsubscribe', [j.result]); return; } x.sub = j.result; porSub.set(j.result, e); firma(e);
    };
    deste.onerror = () => {}; deste.onclose = () => { if (ws !== deste) return; cai('fechou'); };
  }
  function cai(porque) { const x = ws; ws = null; clearInterval(bate); conta.quedas += 1; slot = 0; porId.clear(); porSub.clear(); for (const v of M.values()) { v.sub = null; v.certa = false; v.h = []; } for (const f of [...espera]) f.acorda(); try { x?.close(); } catch { /* ja fechou */ } quedas += 1; diz('fio das contas caiu', porque); setTimeout(abre, Math.min(8000, 150 * 2 ** Math.min(6, quedas))).unref?.(); }
  // Solta o que ninguem olha mais, percebe o fio mudo e confere uma amostra contra a leitura comum.
  let vez = 0; const faxina = setInterval(async () => {
    const t = Date.now(); for (const [e, x] of M) if (t - x.uso > SOLTA) { M.delete(e); if (x.sub !== null && aberto()) { porSub.delete(x.sub); if (lento) { fora.push(x.sub); liga(); } else manda('accountUnsubscribe', [x.sub]); } } if (relogio && aberto() && slotEm && t - slotEm > (lento ? 12000 : 4000)) { cai('ficou mudo'); return; } /* no link de cada pessoa, o primeiro bloco so chega depois de uns 4 s */
    if (!sao() || t - vez < CONFERE) return; const L = [...M].filter(([, x]) => x.certa && t - x.uso < 6000).map(([e]) => e).slice(0, 100); if (!L.length) return; vez = t;
    try { const r = await le(L); let ruim = 0; for (const [i, e] of L.entries()) { const x = M.get(e); if (!x?.certa || x.slot >= r.slot || slot - 1 <= r.slot) continue; const a = limpa(r.contas[i]); if (a?.data[0] !== x.a?.data[0] || a?.lamports !== x.a?.lamports) { ruim += 1; guarda(e, a, r.slot); } } if (ruim) { conta.erradas += ruim; diz('conta atrasada no fio', ruim, 'de', L.length); if (ruim > 2) cai('avisos perdidos'); } } catch { /* sem conferencia agora */ }
  }, 1000); faxina.unref?.();
  abre();
  return {
    // Alguem leu estas contas. ja: assina na primeira leitura; sem isso, na segunda em seis segundos.
    olha(E, { ja = false, calma = false } = {}) { const t = Date.now(); for (const e of E) { const x = M.get(e); if (x) { x.uso = t; continue; } if (!ja) { const p = primeira.get(e); if (!p || t - p > 6000) { if (primeira.size > 5000) primeira.clear(); primeira.set(e, t); continue; } } if (M.size >= TETO || t - (recusou.get(e) || 0) < 15000) continue; M.set(e, { a: null, slot: undefined, uso: t, em: 0, v: 0, sub: null, certa: false, calma, q: null, h: [], desde: 0 }); assina(e, calma); } if (recusou.size > 2000) recusou.clear(); },
    // Compra ou venda mexe em duas contas do mercado, e os avisos chegam com um ou dois milesimos de diferenca. Espera 12 ms desde o ultimo para nunca ler metade.
    async assenta(E) { for (let i = 0; i < 4; i += 1) { const u = Math.max(0, ...E.map((e) => M.get(e)?.em || 0)); const f = 12 - (Date.now() - u); if (f <= 0) return; await new Promise((z) => setTimeout(z, f)); } },
    // Estado de agora, ou null se nao posso garantir.
    tem(e) { const x = M.get(e); return x?.certa && sao() ? { a: x.a, slot: Math.max(x.slot, slot - 1), em: Date.now(), vivo: true } : null; },
    // Compras (1) e vendas (-1) que entraram neste mercado ha menos de 1,5 s, com a idade de cada uma. O cofre do par e a sexta conta da pagina; sem ele, a curva. So responde se esta vendo ao vivo ha um segundo ou mais.
    fluxo(E) { if (!sao()) return undefined; const t = Date.now(); const x = [E[6], E[0]].map((e) => e && M.get(e)).find((y) => y?.certa && y.q !== null); return x && t - x.desde >= 1000 ? x.h.filter(([em]) => t - em < 1500).map(([em, s]) => [t - em, s]) : undefined; },
    versaoDe: (E) => E.reduce((m, e) => Math.max(m, M.get(e)?.v || 0), 0), todas: (E) => sao() && E.every((e) => M.get(e)?.certa),
    // Segura ate alguma destas contas mudar depois da versao que a pessoa ja tem, ou ate o tempo acabar.
    ate(E, desde, ms) { return new Promise((ok) => { const quem = new Set(E); if (E.some((e) => (M.get(e)?.v || 0) > desde)) { ok(true); return; } const f = { quem, acorda: () => { clearTimeout(h); espera.delete(f); ok(true); } }; const h = setTimeout(() => { espera.delete(f); ok(false); }, ms); espera.add(f); }); },
    saude: () => ({ sao: sao(), contas: M.size, certas: [...M.values()].filter((x) => x.certa).length, slot, idade: slotEm ? Date.now() - slotEm : null, esperando: espera.size, ...conta }), zera() { conta.avisos = 0; }, solta() { for (const f of [...espera]) f.acorda(); }, fecha() { clearInterval(faxina); const x = ws; ws = null; clearInterval(bate); x?.close(); },
  };
}
const primeira = new Map();
