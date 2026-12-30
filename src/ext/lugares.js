// Endereco da OG, lido na hora do uso: quando estes modulos carregam, o convite ainda nao foi lido.
import { acesso } from './acesso-dado.js'; globalThis.__OG_LUGAR = { toString: () => acesso.og };
