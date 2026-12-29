// De quem e este pacote. O convite vem no arquivo acesso.json, um por pessoa: nada de acesso fica dentro do codigo. Tem de ser o primeiro import do fundo.
import './lugares.js'; import { acesso } from './acesso-dado.js'; import { DEFAULT_SETTINGS } from '../../../achador-og-20261227/extensao/src/shared/settings.js';
export { acesso };
export const pronto = fetch(chrome.runtime.getURL('acesso.json')).then((r) => r.json()).catch(() => ({})).then(({ codigo = '', base = '', nome = '', dono = false, og = '' }) => {
  const b = String(base).replace(/\/+$/, ''); Object.assign(acesso, { codigo, base: b, nome, dono: dono === true, ordem: `${b}/ordem`, ia: `${b}/ia`, og: og || `${b}/og/${codigo}`, pagina: dono === true ? b : `${b}/c/${codigo}` }); DEFAULT_SETTINGS.apiKey = codigo; return acesso;
});
// Um numero por instalacao, para o convite valer em ate tres aparelhos.
let meu = ''; export const aparelho = async () => { if (meu) return meu; const { aparelho: a } = await chrome.storage.local.get('aparelho'); meu = a || crypto.randomUUID(); if (!a) await chrome.storage.local.set({ aparelho: meu }); return meu; };
