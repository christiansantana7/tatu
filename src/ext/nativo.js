// Entra no Axiom antes da pagina. Na pagina, poe a nossa ordem nos botoes deles. Nos quadros dela (o grafico), so entrega a tecla de verdade para a pagina, antes de o grafico ver.
import { liga } from './noaxiom.js';
if (window === window.top) liga(); else for (const q of ['keydown', 'keyup', 'mousedown', 'mouseup', 'auxclick']) addEventListener(q, (e) => { if (e.isTrusted) try { window.top.__ordemTecla?.(e); } catch { /* quadro de outro site */ } }, true);
