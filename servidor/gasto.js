// Quanto a IA ja gastou hoje, no total e por pessoa. O arquivo sobrevive a reinicio, entao reiniciar nao zera o limite.
import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs'; import { dirname } from 'node:path';

// Dolar por milhao de tokens: entrada, saida, leitura do cache. Preco publico da Anthropic em dez/2026; escrever no cache custa 1,25x a entrada.
const PRECO = { 'claude-opus-5-6': [4, 20, 0.2], 'claude-sonnet-5-6': [2, 10, 0.1], 'claude-haiku-5-5': [0.1, 0.5, 0.01] };
const CARO = [5, 25, 0.5]; const BUSCA = 0.01; // modelo fora da tabela (o substituto numa recusa) conta pelo mais caro

export function custo(modelo, u = {}) {
  const [e, s, l] = PRECO[modelo] || CARO; const novo = u.input_tokens || 0; const grava = u.cache_creation_input_tokens || 0; const lido = u.cache_read_input_tokens || 0;
  const longo = modelo === 'claude-haiku-5-5' && novo + grava + lido > 100_000 ? 5 : 1; // o Haiku tem outra tabela acima de 100 mil
  return (longo * (novo * e + grava * e * 1.25 + lido * l + (u.output_tokens || 0) * s)) / 1e6 + (u.server_tool_use?.web_search_requests || 0) * BUSCA;
}

export const leJson = (arquivo, vazio) => { try { return JSON.parse(readFileSync(arquivo, 'utf8')); } catch (e) { if (e.code === 'ENOENT') return vazio; throw new Error(`${arquivo}: ${e.message}`); } };
export function gravaJson(arquivo, dado) { mkdirSync(dirname(arquivo), { recursive: true }); writeFileSync(`${arquivo}.novo`, JSON.stringify(dado), { mode: 0o600 }); renameSync(`${arquivo}.novo`, arquivo); }

export function criaGasto({ arquivo, tetoDia, tetoPessoa, hoje = () => new Date().toISOString().slice(0, 10) }) {
  let v = leJson(arquivo, { dia: hoje(), total: 0, pessoas: {} }); const preso = new Map(); // preso: reserva das pesquisas que ainda nao acabaram
  const vira = () => { if (v.dia !== hoje()) v = { dia: hoje(), total: 0, pessoas: {} }; };
  const somaPreso = (q) => [...preso.values()].reduce((a, x) => a + (!q || x.pessoa === q ? x.falta : 0), 0);
  return {
    // Reserva antes de comecar: varias pesquisas juntas nao passam do teto. Devolve null se nao cabe.
    reserva(pessoa, valor) {
      vira(); if (v.total + somaPreso() + valor > tetoDia || (v.pessoas[pessoa] || 0) + somaPreso(pessoa) + valor > tetoPessoa) return null;
      const id = Symbol(pessoa); preso.set(id, { pessoa, falta: valor });
      return {
        soma(usd) { vira(); v.total += usd; v.pessoas[pessoa] = (v.pessoas[pessoa] || 0) + usd; const p = preso.get(id); if (p) p.falta = Math.max(0, p.falta - usd); gravaJson(arquivo, v); },
        solta() { preso.delete(id); },
      };
    },
    hoje: () => { vira(); return { total: v.total, pessoas: { ...v.pessoas } }; },
  };
}
