// Quanto pagar para a ordem chegar: quatro escolhas ou um valor. O mesmo no painel e na pagina de ajustes.
import { custoEnvio, ligados } from '../core/config.js'; import { NIVEIS, nivelDe, pesoDoEnvio, reparte } from '../core/ajustes.js'; import { el, num } from './pecas.js';
const cst = (v) => num(v, v < 0.001 ? 4 : v < 0.01 ? 4 : 3); const LE = (t) => Number(String(t).trim().replace(',', '.'));
export function criaVelocidade(muda) {
  const no = el('div', { class: 've' }); const casa = el('label', { class: 'ou' }); let foi; const er = el('p', { class: 'mau', role: 'alert', hidden: '' }); const manda = async (campos) => { const r = await muda(campos); er.textContent = r?.erro || ''; er.hidden = !r?.erro; return r; };
  return { no, outro: casa, poe(c) {
    const nivel = nivelDe(c); const custo = custoEnvio(c); const peso = pesoDoEnvio(c); const k = JSON.stringify([nivel, custo, peso, ligados(c)]); if (k === foi) return; foi = k; const menor = peso.reduce((a, b) => (a.sol < b.sol ? a : b)); const maior = peso.reduce((a, b) => (a.sol > b.sol ? a : b)); const pc = (x) => `${num(x, x < 1 ? 2 : 1)}%`;
    const outro = el('input', { inputmode: 'decimal', 'aria-label': 'Outro valor de envio, em SOL', 'data-fk': 'outro', value: nivel ? '' : num(custo, 6), placeholder: 'outro valor', autocomplete: 'off', onkeydown: (e) => { if (e.key === 'Enter') outro.blur(); }, onchange: async () => { const v = LE(outro.value); if (!outro.value.trim()) return; if (!Number.isFinite(v) || v < 0.00002 || v > 1) { er.textContent = 'Use de 0,00002 a 1 SOL'; er.hidden = false; return; } await manda(reparte(v)); } });
    casa.classList.toggle('on', !nivel); casa.replaceChildren(outro, 'SOL');
    no.replaceChildren(el('div', { class: 'nvs', role: 'group', 'aria-label': 'Velocidade do envio' }, NIVEIS.map((n) => el('button', { type: 'button', 'data-v': n.id, 'aria-pressed': String(n.id === nivel), title: `${num(n.custo, 6)} SOL por ordem`, onclick: () => manda(n.campos) }, [el('b', { txt: n.nome }), el('small', { txt: cst(n.custo) })]))),
      el('p', { txt: `Pesa ${pc(menor.pct)} numa compra de ${num(menor.sol)}${maior.sol !== menor.sol ? ` e ${pc(maior.pct)} numa de ${num(maior.sol)}` : ''}. Sai por ${ligados(c).length} ${ligados(c).length === 1 ? 'caminho' : 'caminhos'} ao mesmo tempo.` }), er);
  } };
}
