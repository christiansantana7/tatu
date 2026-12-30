// Servidor da IA. A chave da API fica no .env desta maquina; a extensao so manda o codigo da pessoa e o endereco da moeda.
// Quem tem um codigo nao consegue usar o credito para outra coisa: o texto do pedido e montado aqui, com dado publico que o servidor mesmo busca.
import { createServer } from 'node:http'; import { createHash } from 'node:crypto'; import { readFileSync, statSync } from 'node:fs'; import { fileURLToPath } from 'node:url'; import { join } from 'node:path';
import { collectContext } from '../src/lore/coleta.js'; import { FalhaIa, MODELOS, completa, criaCliente, resumo } from './ia.js'; import { criaGasto, gravaJson, leJson } from './gasto.js';
const RAIZ = fileURLToPath(new URL('.', import.meta.url)); const ESFORCOS = ['low', 'medium', 'high']; const RESERVA = { rapida: 0.02, completa: 0.5 }; const SOL = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/; const EVM = /^0x[a-fA-F0-9]{40}$/;
const resumoDe = (t) => createHash('sha256').update(t).digest('hex'); const dentro = (p, ms) => Promise.race([p, new Promise((z) => { setTimeout(z, ms, null).unref(); })]);

// Uma pessoa por linha: codigo, espaco, nome. Lido de novo quando o arquivo muda, entao tirar alguem vale na hora.
export function criaPessoas(arquivo) {
  let em = -1; let P = new Map();
  return (codigo) => { let m; try { m = statSync(arquivo).mtimeMs; } catch { return null; } if (m !== em) { em = m; P = new Map(readFileSync(arquivo, 'utf8').split('\n').map((l) => l.trim()).filter((l) => l && !l.startsWith('#')).map((l) => { const [c, ...n] = l.split(/\s+/); return [resumoDe(c), n.join(' ') || resumoDe(c).slice(0, 8)]; })); } return P.get(resumoDe(codigo)) ?? null; };
}
// O perfil do X anexado a moeda entra com seguidores e idade da conta: conta criada ontem chama atencao.
function comPerfil(gente, twitter) { const P = twitter.filter((t) => t.kind === 'profile' && t.handle); const igual = (a, b) => a.toLowerCase() === b.toLowerCase(); const l = gente.map((g) => { const p = P.find((x) => igual(x.handle, g.xHandle))?.profile; return p ? { ...g, followers: p.followers ?? null, joined: p.joined || null } : g; }); for (const { handle, profile } of P) if (!l.some((g) => igual(g.xHandle, handle))) l.unshift({ name: profile?.name || `@${handle}`, role: 'X profile linked to the coin', xHandle: handle, followers: profile?.followers ?? null, joined: profile?.joined || null }); return l.slice(0, 6); }
const paraTela = (r, modo, modelo, ctx) => ({ modo, modelo, em: Date.now(), resumo: r.tldr, lore: r.lore, origem: r.origin, copia: r.isDerivative ? r.derivativeOf || 'a story that already became a coin' : '', gente: comPerfil(r.keyFigures, ctx.twitter), alertas: r.redFlags.slice(0, 6), contas: r.bigAccounts || [], parecidas: r.similarTokens || [], links: r.sources.map((s) => ({ url: s.url, text: s.title })), anexos: ctx.twitter.filter((t) => t.kind !== 'profile').map(({ kind, url }) => ({ url, text: kind === 'community' ? 'X community' : 'Linked post' })) });

export function confere(x) {
  const e = x?.endereco; const evm = typeof e === 'string' && EVM.test(e); if (!evm && !(typeof e === 'string' && SOL.test(e))) return null;
  const chain = evm ? (typeof x.chain === 'string' && /^[a-z0-9]{2,20}$/.test(x.chain) && x.chain !== 'solana' ? x.chain : null) : 'solana'; const n = Math.round(Number(x.buscas));
  return { endereco: evm ? e.toLowerCase() : e, chain, modo: x.modo === 'completa' ? 'completa' : 'rapida', modelo: MODELOS.includes(x.modelo) ? x.modelo : MODELOS[0], esforco: ESFORCOS.includes(x.esforco) ? x.esforco : 'medium', buscas: n >= 1 && n <= 10 ? n : 5, novo: x.novo === true };
}

export function criaServidor({ cliente, pasta, pessoas, tetoDia, tetoPessoa, tetoPesquisa, horas = 12, coleta = collectContext }) {
  const quem = criaPessoas(pessoas); const gasto = criaGasto({ arquivo: join(pasta, 'gasto.json'), tetoDia, tetoPessoa }); const arq = join(pasta, 'pesquisas.json'); let guardadas = leJson(arq, {}); const andando = new Map();
  const guarda = (k, d) => { guardadas[k] = d; guardadas = Object.fromEntries(Object.entries(guardadas).sort((a, b) => b[1].em - a[1].em).slice(0, 1000)); gravaJson(arq, guardadas); };
  async function pesquisa(p, k, conta, diz) {
    const passo = (t) => diz({ passo: t }); const { context, holders } = await coleta({ address: p.endereco, chain: p.chain, mintHint: p.chain === 'solana' ? p.endereco : null }, passo); if (!context.token && !context.pumpFun) throw new FalhaIa('sem_dados');
    const base = { cliente, passo, gastou: (usd) => conta.soma(usd) };
    const { rel, modelo } = p.modo === 'rapida' ? await resumo({ ...base, contexto: context, previa: (t) => diz({ previa: t }) }) : await completa({ ...base, contexto: { ...context, holders: await dentro(holders, 4000) }, modelo: p.modelo, esforco: p.esforco, buscas: p.buscas, teto: tetoPesquisa });
    const dados = paraTela(rel, p.modo, modelo, context); guarda(k, dados); return dados;
  }
  // Duas pessoas na mesma moeda dividem a mesma pesquisa, e a mesma conta.
  async function responde(p, pessoa, manda) {
    const k = `${p.endereco}:${p.modo === 'rapida' ? 'rapida' : p.modelo}`; const g = guardadas[k]; if (g && Date.now() - g.em < (p.novo ? 300_000 : horas * 3600e3)) return { pronto: g };
    let t = andando.get(k);
    if (!t) {
      const conta = gasto.reserva(pessoa, RESERVA[p.modo]); if (!conta) return { erro: 'teto' }; const ouvintes = new Set(); t = { ouvintes, p: null }; andando.set(k, t);
      t.p = pesquisa(p, k, conta, (x) => { for (const f of ouvintes) f(x); }).then((pronto) => ({ pronto }), (e) => { const codigo = e instanceof FalhaIa ? e.codigo : 'falhou'; if (codigo === 'falhou') console.error(new Date().toISOString(), p.modo, p.endereco, e.status || '', e.message); return { erro: codigo }; }).finally(() => { conta.solta(); andando.delete(k); });
    }
    t.ouvintes.add(manda); try { return await t.p; } finally { t.ouvintes.delete(manda); }
  }
  const srv = createServer(async (q, r) => {
    const nega = (n, erro) => { r.writeHead(n, { 'content-type': 'application/json', connection: 'close' }).end(JSON.stringify({ erro })); };
    if (q.method !== 'POST' || new URL(q.url, 'http://x').pathname !== '/pesquisa') return nega(404, 'caminho');
    const codigo = /^Bearer (\S{8,200})$/.exec(q.headers.authorization || '')?.[1]; const pessoa = codigo ? quem(codigo) : null; if (!pessoa) return nega(401, 'codigo');
    let corpo = ''; try { q.setEncoding('utf8'); for await (const x of q) { corpo += x; if (corpo.length > 2000) return nega(413, 'grande'); } } catch { return undefined; }
    let p = null; try { p = confere(JSON.parse(corpo)); } catch { /* cai na recusa abaixo */ } if (!p) return nega(400, 'pedido');
    // Uma linha de JSON por novidade. A linha vazia de tempos em tempos segura a ligacao aberta na pesquisa longa.
    r.writeHead(200, { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store', 'x-accel-buffering': 'no' }); r.write('\n'); const manda = (x) => { if (!r.destroyed) r.write(`${JSON.stringify(x)}\n`); }; const bate = setInterval(() => { if (!r.destroyed) r.write('\n'); }, 15000);
    try { manda(await responde(p, pessoa, manda)); } catch (e) { console.error(e); manda({ erro: 'falhou' }); } finally { clearInterval(bate); r.end(); } return undefined;
  });
  return { srv, gasto };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const env = process.env; const usd = (n, v) => { const x = env[n] === undefined || env[n] === '' ? v : Number(env[n]); if (!(x > 0)) throw new Error(`${n} tem de ser um valor em dolar maior que zero`); return x; };
  if (!env.ANTHROPIC_API_KEY) { console.error('Falta ANTHROPIC_API_KEY. Copie .env.example para .env e ponha a chave nele.'); process.exit(1); }
  const pessoas = join(RAIZ, 'pessoas.txt'); try { statSync(pessoas); } catch { console.error('Falta servidor/pessoas.txt: uma pessoa por linha, codigo e nome. Sem ele ninguem entra.'); }
  const { srv } = criaServidor({ cliente: criaCliente(env.ANTHROPIC_API_KEY), pasta: join(RAIZ, 'dados'), pessoas, tetoDia: usd('TETO_DIA_USD', 20), tetoPessoa: usd('TETO_PESSOA_USD', 2), tetoPesquisa: usd('TETO_PESQUISA_USD', 1) });
  srv.listen(Number(env.PORTA) || 8787, env.ESCUTA || '127.0.0.1', () => console.log(`IA do Tatu em ${srv.address().address}:${srv.address().port}`));
}
