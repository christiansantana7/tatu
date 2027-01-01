// O link de quem traz gente: tatu.run/r/CODIGO. Ninguem se cadastra.
// O codigo sai do cofre de cashback da propria pessoa: e o mesmo depois de reinstalar, e por ele nao se chega a carteira sem ja conhece-la. O servidor faz a mesma conta (porteiro/afiliados.mjs) e so fica sabendo do cofre quando ela aperta Copy. Se dois cofres derem o mesmo codigo, o servidor devolve um mais comprido.
const LETRAS = 'abcdefghijkmnpqrstuvwxyz23456789'; /* 32, sem l, o, 0 e 1, que se confundem */ export const SITE = 'https://tatu.run';
export async function codigoDe(cofre, tamanho = 7) { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`tatu.run/r/${cofre}`))); return Array.from(h.slice(0, tamanho), (b) => LETRAS[b & 31]).join(''); }
// Como o 1% de quem vem pelo link se divide, em partes do proprio 1%. Vem do servidor; numero que nao fecha em 100 nao aparece na tela.
export const linkBom = (x) => { const v = Number(x?.volta); const d = Number(x?.dele); return Number.isFinite(v) && Number.isFinite(d) && v >= 75 && d >= 0 && v + d <= 100 ? { volta: v, dele: d } : null; };
