// O mundo do Tatu nas nossas telas: superficie de papel, grama, terra e a toca onde o cashback junta. Desenho aprovado em desenho/cara.mjs; as gravuras sao as do site (gravura.js).
// So as telas nossas usam isto. O que aparece dentro do Axiom e da GMGN continua com a cara deles.
import LONDRINA from '../fonte/londrina-900.woff2'; import { achados, bola, curva, goiva, poli, sorte, svg, tatu, treme } from './gravura.js'; import { poeFonte } from './pecas.js';
export function poeLetras() { poeFonte(); try { const f = new FontFace('Ordem Londrina', LONDRINA, { weight: '900' }); document.fonts.add(f); f.load().catch(() => {}); } catch { /* fica a fonte do sistema */ } }
// Desenho pronto vira no da pagina uma vez e depois so se copia.
const feitos = new Map(); const no = (k, faz) => { if (!feitos.has(k)) feitos.set(k, new DOMParser().parseFromString(faz().replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" '), 'image/svg+xml').documentElement); return document.importNode(feitos.get(k), true); };
const W = 360; const { cos, sin } = Math; const roda = (n, x, y, r) => Array.from({ length: n }, (_, i) => [x + cos((i / n) * 6.283) * r, y + sin((i / n) * 6.283) * r]);

// ---- A terra, a grama e a toca ligada na superficie. Fechada, a grama passa por cima da boca.
const grama = (r, de, ate) => { const P = [[de, 9]]; for (let x = de; x <= ate; x += 5 + r() * 8) P.push([x, r() < 0.42 ? -13 + r() * 6 : -4 + r() * 5]); P.push([ate, 9]); return poli(P, 't'); };
const marcas = (r, h, n) => { let s = ''; for (let i = 0; i < n; i += 1) { const x = r() * W; const y = 16 + r() * (h - 20); s += goiva([x, y], [x + 6 + r() * 9, y + (r() - 0.5) * 3], 3 + r() * 2.4, r, 'm'); } return s; };
const CHAO = [[341, 52], [346, 98], [339, 142], [304, 165], [214, 171], [120, 170], [46, 164], [18, 138], [15, 98], [18, 54], [42, 29], [90, 23], [150, 24]]; const TOCA = [...CHAO, [210, 27], [236, 15], [239, -4], [241, -14], [323, -14], [323, -4], [325, 20]]; const FECHADA = [...CHAO, [210, 22], [268, 23], [318, 31]]; const BOCA = [246, 317];
// A moeda que cada ordem deixa, e o lugar de cada uma no monte.
const moedinha = (x, y, k, s) => { const r = sorte(s); let g = poli(treme(roda(17, x, y, k), r, k * 0.05), 't') + poli(treme(roda(17, x, y, k * 0.58), r, k * 0.05), 'o'); for (let i = 0; i < 9; i += 1) { const a = (i / 9) * 6.283 + s; g += goiva([x + cos(a) * k * 0.68, y + sin(a) * k * 0.68], [x + cos(a) * k * 0.92, y + sin(a) * k * 0.92], k * 0.17, r, 'v'); } return g; };
const LUGAR = [[52, 146], [80, 151], [108, 152], [136, 152], [164, 152], [66, 125], [94, 128], [122, 129], [150, 129]]; export const CABEM = LUGAR.length;
const bicho = (x, y, k, { vira, gira = 0 } = {}) => `<g transform="translate(${x} ${y}) rotate(${gira}) scale(${vira ? -k : k} ${k})">${tatu(7)}</g>`;
// quem: 'guarda' olha as moedas, 'sai' sobe com uma, 'espera' ao lado da toca vazia, 'dorme' enrolado com a chave.
const QUEM = { guarda: () => bicho(330, 104, 0.2, { vira: true }), sai: () => bicho(203, 127, 0.2, { gira: -58 }) + moedinha(285, 11, 12.5, 44), espera: () => bicho(203, 98, 0.204), dorme: () => `<g transform="translate(222 59) scale(.275)">${bola(11)}</g>`, '': () => '' }; export const ALTO = 182;
export const toca = ({ quem = 'espera', moedas = 0, aberta = true } = {}) => no(`toca ${quem} ${moedas} ${aberta}`, () => { const r = sorte(5); const n = Math.min(CABEM, moedas); return svg(W, ALTO, marcas(sorte(8), ALTO, 23) + poli(treme(curva(aberta ? TOCA : FECHADA, 10), sorte(6), 1.5), 'v') + (aberta ? grama(r, -4, BOCA[0]) + grama(r, BOCA[1], W + 4) : grama(r, -4, W + 4)) + LUGAR.slice(0, n).map(([x, y], i) => moedinha(x, y, 13.4, 31 + i)).join('') + QUEM[quem](), 'mundo'); });
// So o chao, sem toca, para as telas de aviso. `larga`: quantos px a grama cobre.
export const chao = (larga = W, h = 30) => no(`chao ${larga} ${h}`, () => { const r = sorte(12); return svg(larga, h, grama(r, -4, larga + 4), 'mundo chao'); });

// ---- Pecas soltas
const sol = (x, y, k) => { const r = sorte(19); let g = poli(treme(roda(15, x, y, k), r, k * 0.05), 'b'); for (let i = 0; i < 16; i += 1) { const a = (i / 16) * 6.283 + 0.12; const l = i % 2 ? 1.5 : 1.86; const P = (t, q) => [x + cos(a + t) * k * q, y + sin(a + t) * k * q]; g += poli([P(-0.11, 1.18), P(0, l), P(0.11, 1.18)], 'b'); } return g; };
const chave = () => { const r = sorte(33); return poli(treme([[54, 53], [110, 52], [111, 66], [104, 67], [104, 82], [94, 82], [93, 67], [86, 67], [86, 78], [76, 78], [75, 67], [54, 68]], r, 0.8)) + poli(treme(roda(14, 36, 60, 27), r, 1)) + poli(treme(roda(14, 36, 60, 12), r, 0.8), 'v'); };
// Cada assunto dos ajustes ganha uma gravura: eles ficam no fundo da terra, com o que esta enterrado.
const PECA = { sol: () => sol(60, 60, 30), chave, moeda: () => moedinha(60, 60, 46, 31), lapide: () => achados.lapide(), ...Object.fromEntries(['osso', 'caveira', 'foguete', 'concha', 'peixe'].map((k) => [k, () => achados[k]()])) };
export const peca = (k) => no(`peca ${k}`, () => svg(120, 120, PECA[k](), `peca g-${k}`)); export const andando = () => no('andando', () => svg(640, 330, tatu(7), 'andando')); export const enrolado = () => no('enrolado', () => `<svg viewBox="36 40 384 356" class="enrolado" aria-hidden="true">${bola(11)}</svg>`);
