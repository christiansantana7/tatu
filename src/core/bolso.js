// Quanto uma carteira ja pos e tirou de uma moeda, lido das transacoes da conta dela na rede. Vale para ordem feita em qualquer lugar. Cada transacao so e lida uma vez. O que a ordem poe no cofre de cashback continua sendo da pessoa: nao conta como gasto.
import { cofreDe } from './tx.js';
export function criaBolso(rpc) {
  const lidas = new Map(); const indo = new Map(); const soma = (L, mint, dono) => (L || []).filter((b) => b.mint === mint && b.owner === dono).reduce((a, b) => a + BigInt(b.uiTokenAmount.amount), 0n);
  function le(sig, dono, mint, conta, cofre) {
    const k = `${sig}${conta}`; if (lidas.has(k)) return lidas.get(k); if (indo.has(k)) return indo.get(k);
    const p = rpc('getTransaction', [sig, { encoding: 'jsonParsed', maxSupportedTransactionVersion: 1, commitment: 'confirmed' }]).then((t) => { if (!t) throw new Error('The network does not show this order yet'); const K = t.transaction.message.accountKeys.map((x) => x.pubkey ?? x); const i = K.indexOf(dono); const j = K.indexOf(conta); const c = K.indexOf(cofre); const mudou = (n) => (n < 0 ? 0 : t.meta.postBalances[n] - t.meta.preBalances[n]); const r = { sol: mudou(i) + mudou(c), antes: soma(t.meta.preTokenBalances, mint, dono), depois: soma(t.meta.postTokenBalances, mint, dono), aluguel: j < 0 ? 0 : t.meta.postBalances[j], em: t.blockTime }; if (lidas.size > 20000) lidas.clear(); lidas.set(k, r); return r; }).finally(() => indo.delete(k)); indo.set(k, p); return p;
  }
  return async function bolso({ dono, mint, conta }) {
    const cofre = await cofreDe(dono);
    const S = (await rpc('getSignaturesForAddress', [conta, { limit: 40, commitment: 'confirmed' }])).filter((x) => !x.err).map((x) => x.signature).reverse(); const T = []; for (let i = 0; i < S.length; i += 6) T.push(...(await Promise.all(S.slice(i, i + 6).map((s) => le(s, dono, mint, conta, cofre)))));
    // Conta desde a ultima vez que a carteira ficou sem a moeda: posicao nova nao carrega a antiga.
    let r = { gasto: 0, recebido: 0, aluguel: 0, n: 0, desde: null, tokens: 0n, parcial: false }; for (const [i, t] of T.entries()) { if (t.antes === 0n && t.depois > 0n) r = { gasto: 0, recebido: 0, aluguel: 0, n: 0, desde: t.em, tokens: 0n, parcial: false }; else if (i === 0 && t.antes > 0n) r.parcial = true; if (t.sol < 0) r.gasto -= t.sol; else r.recebido += t.sol; r.aluguel = t.aluguel; r.tokens = t.depois; r.n += 1; }
    return { gasto: r.gasto / 1e9, recebido: r.recebido / 1e9, aluguel: r.aluguel / 1e9, n: r.n, desde: r.desde, tokens: String(r.tokens), parcial: r.parcial };
  };
}
