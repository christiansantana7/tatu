// A funcao do Supabase. A chave da API fica nos segredos do projeto; a extensao so manda o codigo da pessoa e o endereco da moeda.
import { criaAtende } from './atende.js'; import { criaBanco } from './banco.js'; import { criaCliente } from './ia.js';
// O plano gratis encerra a funcao 150 s depois de ligada, contando de quando ela ligou e nao do pedido.
const ACABA = Date.now() + 138_000; const env = (n) => Deno.env.get(n) || '';
const chave = JSON.parse(env('SUPABASE_SECRET_KEYS') || '{}').default || env('SUPABASE_SERVICE_ROLE_KEY'); const banco = criaBanco({ url: env('SUPABASE_URL'), chave }); let cliente = null;
const atende = criaAtende({ banco, cliente: () => { const k = env('ANTHROPIC_API_KEY').trim(); if (!k) throw new Error('falta o segredo ANTHROPIC_API_KEY'); cliente ||= criaCliente(k); return cliente; }, prazo: () => ACABA });
Deno.serve(atende);
