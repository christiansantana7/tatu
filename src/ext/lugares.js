// Enderecos da OG e da IA, lidos na hora do uso: quando estes modulos carregam, o convite ainda nao foi lido.
import { acesso } from './acesso-dado.js'; globalThis.__OG_LUGAR = { toString: () => acesso.og }; globalThis.__IA_LUGAR = { get url() { return acesso.ia; }, get code() { return acesso.codigo; } };
