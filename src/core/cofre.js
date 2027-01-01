// Duas coisas diferentes:
// 1. A chave de OPERAR (soAssina): o Chrome guarda e ela so assina. Pedir para exportar da erro, ate para o nosso codigo. Nunca pede senha.
// 2. A COPIA da chave, a que a pessoa pode ver: cifrada neste arquivo, com a senha dela ou, se ela nao quis senha, com uma que a extensao sorteia. Nenhuma das duas vai para o servidor.
import { paraAssinar, paraSacar } from './provado.js';
import { cofreDe, de58, numeroDe, para58 } from './tx.js';
const S = crypto.subtle; const VOLTAS = 600000; const P8 = Uint8Array.from([0x30, 0x2e, 2, 1, 0, 0x30, 5, 6, 3, 0x2b, 0x65, 0x70, 4, 0x22, 4, 0x20]);
export const paraB64 = (b) => btoa(String.fromCharCode(...b)); export const deB64 = (t) => Uint8Array.from(atob(t.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const chave = (semente, sai) => S.importKey('pkcs8', Uint8Array.from([...P8, ...semente]), 'Ed25519', sai, ['sign']);
const publica = async (semente) => deB64((await S.exportKey('jwk', await chave(semente, true))).x);
const daSenha = async (senha, sal, sai = false) => S.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: VOLTAS }, await S.importKey('raw', new TextEncoder().encode(senha), 'PBKDF2', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, sai, ['encrypt', 'decrypt']);
export async function cria() { const semente = crypto.getRandomValues(new Uint8Array(32)); return { semente, endereco: para58(await publica(semente)) }; }
export async function importa(texto) {
  const t = String(texto).trim(); let b; try { b = t.startsWith('[') ? Uint8Array.from(JSON.parse(t)) : de58(t); } catch { throw new Error('This does not look like a Solana key'); }
  if (b.length === 32) throw new Error('This is the public address. The private key goes here'); if (b.length !== 64) throw new Error('This does not look like a Solana key'); const semente = b.slice(0, 32); const pub = await publica(semente); if (pub.some((x, i) => x !== b[32 + i])) throw new Error('The key is incomplete or mixed up'); return { semente, endereco: para58(pub) };
}
export const exporta = async (semente) => para58(Uint8Array.from([...semente, ...(await publica(semente))]));
export async function tranca(semente, senha) { if (typeof senha !== 'string' || senha.length < 8) throw new Error('Use a password with 8 characters or more'); const sal = crypto.getRandomValues(new Uint8Array(16)); const k = await daSenha(senha, sal); return { v: 1, sal: paraB64(sal), ...(await cifra(k, semente)), endereco: para58(await publica(semente)), caixa: await fazCaixa(k) }; }
// So a primeira. Serve para uma carteira guardada sozinha e para conferir a senha.
export async function abre(cofre, senha) { const { mais: _, ...um } = cofre; const s = (await abreTodas(um, senha)).sementes[cofre.endereco]; if (!s) throw new Error('Wrong password'); return s; }
// A chave de operar: entra no Chrome e nao sai mais.
export const soAssina = (semente) => chave(semente, false);
export const RECUSADA = 'This order did not pass the safety check, so nothing was signed'; // Nenhum codigo da extensao usa esta sem passar pelo fiscal; prova/prova.sh confere.
export const assinaCrua = async (k, msg) => new Uint8Array(await S.sign('Ed25519', k instanceof CryptoKey ? k : await soAssina(k), msg));
// O unico lugar em que a chave da pessoa assina, e so os bytes que um dos dois fiscais escritos pelo Lean devolveu. Vazio: nao passou, e nada e assinado.
const assinaVisto = async (k, b) => { if (!b.length) throw new Error(RECUSADA); const msg = Uint8Array.from(b, Number); return { msg, assinatura: await assinaCrua(k, msg) }; };
// `paraAssinar` confere a ordem contra o que a pessoa mandou.
export const assinaOrdem = async (k, pedido, ficha) => assinaVisto(k, paraAssinar(pedido, ficha));
// `paraSacar` so deixa passar dinheiro do cofre de cashback para a carteira da propria pessoa.
export const assinaSaque = async (k, dono, ficha) => assinaVisto(k, paraSacar(numeroDe(dono), numeroDe(await cofreDe(dono)), ficha));

// ---- Varias carteiras, uma senha so. A primeira fica onde sempre esteve; as outras entram em `mais`, cifradas com a mesma chave, cada uma com o seu iv. Assim a versao antiga da extensao continua abrindo a primeira, e nada precisa ser convertido.
export const itens = (c) => (c ? [{ endereco: c.endereco, ...(c.e && { e: c.e }), iv: c.iv, dados: c.dados }, ...(c.mais || [])] : []); export const enderecosDo = (c) => itens(c).map((x) => x.endereco);
const cifra = async (k, semente) => { const iv = crypto.getRandomValues(new Uint8Array(12)); return { iv: paraB64(iv), dados: paraB64(new Uint8Array(await S.encrypt({ name: 'AES-GCM', iv }, k, semente))) }; };
const decifra = async (k, x) => new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: deB64(x.iv) }, k, deB64(x.dados))); const iguais = (a, b) => a.length === b.length && a.every((x, i) => x === b[i]);
// ---- A caixa. Por carteira nova no cofre nao pede senha: qualquer um poe, so a senha tira. Cada chave vai cifrada para a caixa com um par descartavel, e a chave que abre a caixa fica cifrada com a senha.
const EC = { name: 'ECDH', namedCurve: 'P-256' }; const cru = async (k) => new Uint8Array(await S.exportKey('raw', k)); const pubDe = (x) => S.importKey('raw', deB64(x), EC, false, []);
const deDois = async (priv, pub, sal, usos) => S.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: sal, info: new TextEncoder().encode('caixa') }, await S.importKey('raw', await S.deriveBits({ name: 'ECDH', public: pub }, priv, 256), 'HKDF', false, ['deriveKey']), { name: 'AES-GCM', length: 256 }, false, usos);
const lacra = async (caixa, endereco, semente) => { const p = await S.generateKey(EC, false, ['deriveBits']); const e = await cru(p.publicKey); const k = await deDois(p.privateKey, await pubDe(caixa.pub), e, ['encrypt', 'decrypt']); const x = { endereco, e: paraB64(e), ...(await cifra(k, semente)) }; if (!iguais(await decifra(k, x), semente)) throw new Error('Could not store this key'); return x; };
const abreCaixa = async (k, caixa) => S.importKey('pkcs8', await decifra(k, caixa), EC, false, ['deriveBits']); const deslacra = async (priv, x) => { const e = deB64(x.e); return decifra(await deDois(priv, await pubDe(x.e), e, ['decrypt']), x); };
// Faz a caixa e prova, antes de usar, que o que entra nela sai igual com a chave da senha.
async function fazCaixa(k) { const p = await S.generateKey(EC, true, ['deriveBits']); const caixa = { pub: paraB64(await cru(p.publicKey)), ...(await cifra(k, new Uint8Array(await S.exportKey('pkcs8', p.privateKey)))) }; const x = crypto.getRandomValues(new Uint8Array(32)); if (!iguais(await deslacra(await abreCaixa(k, caixa), await lacra(caixa, 'prova', x)), x)) throw new Error('Could not prepare the vault'); return caixa; }
// Cofre de versao antiga ganha a caixa na hora em que a senha e digitada.
export const comCaixa = async (cofre, chaveCrua) => (cofre.caixa ? cofre : { ...cofre, caixa: await fazCaixa(await S.importKey('raw', chaveCrua, { name: 'AES-GCM' }, false, ['encrypt', 'decrypt'])) });
// Abre todas de uma vez. Uma estragada nao impede as outras: vai em `ruins`. O que sai so vale se for mesmo a chave daquele endereco.
export async function abreTodas(cofre, senha) {
  const k = await daSenha(String(senha), deB64(cofre.sal), true); const L = itens(cofre); let priv = null; const sementes = {}; const ruins = []; if (cofre.caixa) try { priv = await abreCaixa(k, cofre.caixa); } catch { throw new Error('Wrong password'); }
  for (const [i, x] of L.entries()) try { const s = x.e ? await deslacra(priv, x) : await decifra(k, x); if (para58(await publica(s)) !== x.endereco) throw new Error('trocada'); sementes[x.endereco] = s; } catch { if (!i && !priv) throw new Error('Wrong password'); ruins.push(x.endereco); } return { chave: await cru(k), sementes, ruins };
}
// Poe mais uma, pela caixa, sem senha nenhuma.
export async function junta(cofre, semente) {
  const endereco = para58(await publica(semente)); if (enderecosDo(cofre).includes(endereco)) return { cofre, endereco, repetida: true }; if (!cofre.caixa) throw new Error('Type the password first'); return { cofre: { ...cofre, mais: [...(cofre.mais || []), await lacra(cofre.caixa, endereco, semente)] }, endereco };
}
// O mesmo cofre com outra senha. So devolve depois de abrir o novo e ver que cada chave voltou igual.
export async function refaz(cofre, sementes, senha) {
  const L = enderecosDo(cofre); if (L.some((e) => !sementes[e])) throw new Error('One of the wallets still has to be unlocked'); let novo = await tranca(sementes[L[0]], senha); for (const e of L.slice(1)) novo = (await junta(novo, sementes[e])).cofre;
  const A = await abreTodas(novo, senha); if (A.ruins.length || L.some((e) => !A.sementes[e] || A.sementes[e].some((b, i) => b !== sementes[e][i]))) throw new Error('Could not change the password'); return novo;
}
// Tira uma. Se era a primeira, a seguinte toma o lugar dela.
export function semEsta(cofre, endereco) { const [um, ...mais] = itens(cofre).filter((x) => x.endereco !== endereco); if (!um) return null; const { v, sal, caixa } = cofre; return { v, sal, ...(caixa && { caixa }), ...um, ...(mais.length && { mais }) }; }
// Texto colado com uma ou varias chaves, com nome, virgula ou linha no meio.
export const separaChaves = (texto) => [...new Set(String(texto).match(/\[[\d,\s]+\]|[1-9A-HJ-NP-Za-km-z]{64,90}/g) || [])];
