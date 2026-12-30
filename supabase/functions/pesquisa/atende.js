// Atende a pesquisa com IA. A extensao so manda o codigo da pessoa e o endereco da moeda.
// Quem tem um codigo nao consegue usar o credito para outra coisa: o texto do pedido e montado aqui, com dado publico que a funcao mesma busca.
import { collectContext } from '../../../src/lore/coleta.js'; import { FalhaIa, MODELOS, completa, resumo } from './ia.js';
const ESFORCOS = ['low', 'medium', 'high']; const RESERVA = { rapida: 0.02, completa: 0.5 }; const SOL = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/; const BUSCAS = 3; const EVM = /^0x[a-fA-F0-9]{40}$/;
const dentro = (p, ms) => Promise.race([p, new Promise((z) => { setTimeout(z, ms, null); })]);

// O perfil do X anexado a moeda entra com seguidores e idade da conta: conta criada ontem chama atencao.
function comPerfil(gente, twitter) { const P = twitter.filter((t) => t.kind === 'profile' && t.handle); const igual = (a, b) => a.toLowerCase() === b.toLowerCase(); const l = gente.map((g) => { const p = P.find((x) => igual(x.handle, g.xHandle))?.profile; return p ? { ...g, followers: p.followers ?? null, joined: p.joined || null } : g; }); for (const { handle, profile } of P) if (!l.some((g) => igual(g.xHandle, handle))) l.unshift({ name: profile?.name || `@${handle}`, role: 'X profile linked to the coin', xHandle: handle, followers: profile?.followers ?? null, joined: profile?.joined || null }); return l.slice(0, 6); }
const paraTela = (r, modo, modelo, ctx) => ({ modo, modelo, em: Date.now(), resumo: r.tldr, lore: r.lore, origem: r.origin, copia: r.isDerivative ? r.derivativeOf || 'a story that already became a coin' : '', gente: comPerfil(r.keyFigures, ctx.twitter), alertas: r.redFlags.slice(0, 6), contas: r.bigAccounts || [], parecidas: r.similarTokens || [], links: r.sources.map((s) => ({ url: s.url, text: s.title })), anexos: ctx.twitter.filter((t) => t.kind !== 'profile').map(({ kind, url }) => ({ url, text: kind === 'community' ? 'X community' : 'Linked post' })) });

export function confere(x) {
  const e = x?.endereco; const evm = typeof e === 'string' && EVM.test(e); if (!evm && !(typeof e === 'string' && SOL.test(e))) return null;
  const chain = evm ? (typeof x.chain === 'string' && /^[a-z0-9]{2,20}$/.test(x.chain) && x.chain !== 'solana' ? x.chain : null) : 'solana'; const n = Math.round(Number(x.buscas));
  return { endereco: evm ? e.toLowerCase() : e, chain, modo: x.modo === 'completa' ? 'completa' : 'rapida', modelo: MODELOS.includes(x.modelo) ? x.modelo : MODELOS[0], esforco: ESFORCOS.includes(x.esforco) ? x.esforco : 'medium', buscas: n >= 1 && n <= BUSCAS ? n : BUSCAS, novo: x.novo === true };
}

export function criaAtende({ cliente, banco, prazo = () => Date.now() + 138_000, horas = 12, coleta = collectContext }) {
  const andando = new Map();
  async function pesquisa(p, k, conta, pessoa, diz) {
    const acaba = prazo(); const passo = (t) => diz({ passo: t }); const { context, holders } = await coleta({ address: p.endereco, chain: p.chain, mintHint: p.chain === 'solana' ? p.endereco : null }, passo); if (!context.token && !context.pumpFun) throw new FalhaIa('sem_dados');
    const base = { cliente: cliente(), passo, acaba, gastou: (usd) => banco.soma(conta.id, pessoa, usd) };
    const { rel, modelo } = p.modo === 'rapida' ? await resumo({ ...base, contexto: context, previa: (t) => diz({ previa: t }) }) : await completa({ ...base, contexto: { ...context, holders: await dentro(holders, 4000) }, modelo: p.modelo, esforco: p.esforco, buscas: p.buscas, teto: Number(conta.teto) });
    const dados = paraTela(rel, p.modo, modelo, context); await banco.guarda(k, dados).catch((e) => console.error(e.message)); return dados; // ja foi pago: entrega mesmo sem guardar
  }
  async function comeca(p, k, pessoa, diz) {
    const g = await banco.guardada(k); if (g && Date.now() - g.em < (p.novo ? 300_000 : horas * 3600e3)) return { pronto: g };
    const conta = await banco.reserva(pessoa, RESERVA[p.modo]); if (!conta) return { erro: 'teto' };
    try { return { pronto: await pesquisa(p, k, conta, pessoa, diz) }; }
    catch (e) { const erro = e instanceof FalhaIa ? e.codigo : 'falhou'; if (erro === 'falhou') console.error(p.modo, p.endereco, e.status || '', e.message); return { erro }; }
    finally { await banco.solta(conta.id).catch(() => {}); }
  }
  // Duas pessoas na mesma moeda ao mesmo tempo dividem a mesma pesquisa, e a mesma conta.
  async function responde(p, pessoa, manda) {
    const k = `${p.endereco}:${p.modo === 'rapida' ? 'rapida' : p.modelo}`; let t = andando.get(k);
    if (!t) { const ouvintes = new Set(); t = { ouvintes, p: null }; andando.set(k, t); t.p = comeca(p, k, pessoa, (x) => { for (const f of ouvintes) f(x); }).finally(() => andando.delete(k)); }
    t.ouvintes.add(manda); try { return await t.p; } finally { t.ouvintes.delete(manda); }
  }
  const nega = (n, erro) => Response.json({ erro }, { status: n });
  return async (q) => {
    if (q.method !== 'POST') return nega(404, 'caminho'); const codigo = /^Bearer (\S{8,200})$/.exec(q.headers.get('authorization') || '')?.[1]; if (!codigo) return nega(401, 'codigo');
    let pessoa; try { pessoa = await banco.quem(codigo); } catch (e) { console.error(e.message); return nega(503, 'falhou'); } if (!pessoa) return nega(401, 'codigo');
    if (Number(q.headers.get('content-length')) > 2000) return nega(413, 'grande'); const corpo = await q.text(); if (corpo.length > 2000) return nega(413, 'grande');
    let p = null; try { p = confere(JSON.parse(corpo)); } catch { /* cai na recusa abaixo */ } if (!p) return nega(400, 'pedido');
    // Uma linha de JSON por novidade. A linha vazia de tempos em tempos segura a ligacao aberta na pesquisa longa.
    const E = new TextEncoder(); let aberto = true; let bate; let c; const linha = (t) => { if (aberto) try { c.enqueue(E.encode(`${t}\n`)); } catch { aberto = false; } }; const manda = (x) => linha(JSON.stringify(x));
    const fluxo = new ReadableStream({ start(x) { c = x; linha(''); bate = setInterval(linha, 15000, ''); }, cancel() { aberto = false; clearInterval(bate); } });
    const fim = responde(p, pessoa, manda).catch((e) => { console.error(e.message); return { erro: 'falhou' }; }).then((x) => { manda(x); clearInterval(bate); if (aberto) c.close(); aberto = false; });
    globalThis.EdgeRuntime?.waitUntil?.(fim); // quem fechou a tela no meio ainda deixa a pesquisa pronta para o proximo
    return new Response(fluxo, { headers: { 'content-type': 'application/x-ndjson', 'cache-control': 'no-store' } });
  };
}
