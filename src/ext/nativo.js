// Entra no Axiom e na GMGN antes da pagina. Na pagina, poe a nossa ordem nos botoes deles. Nos quadros do Axiom (o grafico), so entrega a tecla de verdade para a pagina, antes de o grafico ver; a GMGN nao obedece tecla apertada no grafico, e nos tambem nao.
import { AXIOM, GMGN, liga } from './noaxiom.js';
const gmgn = /(^|\.)gmgn\.ai$/.test(location.hostname);
if (window === window.top) liga(gmgn ? GMGN : AXIOM); else if (!gmgn) for (const q of ['keydown', 'keyup', 'mousedown', 'mouseup', 'auxclick']) addEventListener(q, (e) => { if (e.isTrusted) try { window.top.__ordemTecla?.(e); } catch { /* quadro de outro site */ } }, true);
