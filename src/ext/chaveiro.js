// As chaves de operar, guardadas pelo proprio Chrome. Cada uma so assina: pedir para exportar da erro, ate para o nosso codigo. O IndexedDB e o unico lugar que guarda uma chave assim, e ela sobrevive a fechar o Chrome e a atualizar a extensao.
let banco = null;
const abreBanco = () => (banco ||= new Promise((ok, no) => { const q = indexedDB.open('chaveiro', 1); q.onupgradeneeded = () => q.result.createObjectStore('chaves'); q.onsuccess = () => { const b = q.result; b.onclose = () => { banco = null; }; b.onversionchange = () => { b.close(); banco = null; }; ok(b); }; q.onerror = () => { banco = null; no(q.error); }; }));
// O Chrome pode fechar o banco por conta dele: abre de novo e tenta mais uma vez.
async function usa(modo, f, outra = true) { let t; try { t = (await abreBanco()).transaction('chaves', modo); } catch (e) { banco = null; if (outra) return usa(modo, f, false); throw e; } return new Promise((ok, no) => { t.oncomplete = () => ok(); t.onerror = () => no(t.error); t.onabort = () => no(t.error || new Error('O Chrome não guardou a chave')); f(t.objectStore('chaves')); }); }
export async function pegaChaves(L) { const R = {}; if (L.length) await usa('readonly', (o) => { for (const e of L) { const q = o.get(e); q.onsuccess = () => { if (q.result) R[e] = q.result; }; } }); return R; }
export const poeChaves = (P) => usa('readwrite', (o) => { for (const [e, k] of P) o.put(k, e); });
export const tiraChaves = (L) => usa('readwrite', (o) => { for (const e of L) o.delete(e); });
export const limpaChaves = () => usa('readwrite', (o) => { o.clear(); });
