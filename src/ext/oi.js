// A primeira tela de quem instala. Nao pede chave, conta nem assinatura: o lore e a OG ja funcionam no Axiom. A chave so entra quando a pessoa quiser operar por aqui, no Axiom ou na GMGN.
// O oi.html sai de tatu-site/oi.mjs.
import LONDRINA from '../fonte/londrina-900.woff2'; import { casaTxt, volta } from '../core/config.js'; import { poeFonte } from './pecas.js';
poeFonte(); try { const f = new FontFace('Londrina', LONDRINA, { weight: '900' }); document.fonts.add(f); f.load().catch(() => {}); } catch { /* fica a fonte do sistema */ }
const $ = (i) => document.getElementById(i); const manda = (m) => chrome.runtime.sendMessage(m).catch(() => null); let ax = null;
// Quem usa o Tatu paga a taxa da casa. Ela e dita aqui tambem, antes de a pessoa escolher.
const le = async () => { const r = await manda({ tipo: 'marcada' }); if (!r || r.barrada) return; ax = r; $('nossa').textContent = r.casa ? ` Tatu gives ${volta(r.casa)}% of it back: you pay ${casaTxt(r.casa)}.` : ''; }; le(); addEventListener('focus', le);
// O Axiom aberto antes de instalar so passa a mostrar depois de recarregar.
$('vai').addEventListener('click', async () => { await Promise.race([le(), new Promise((z) => setTimeout(z, 400))]); manda({ tipo: 'aba_axiom', onde: 'Axiom' /* a historia e a OG so aparecem la */, recarrega: !!ax?.mudo && ax.nome !== 'GMGN' }); });
$('chave').addEventListener('click', () => location.assign('comeco.html')); $('gmgn').addEventListener('click', () => location.assign('comeco.html#gmgn'));
