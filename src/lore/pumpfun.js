import { fetchJson, truncate } from './http.js';

// Public pump.fun metadata: the creator's description is often the whole lore.
export async function getPumpFunCoin(mint) {
  if (!mint) return null;
  // The one-coin route is gone (404); the search answers by mint too.
  const found = await fetchJson(`https://frontend-api-v3.pump.fun/coins/search-v2?searchTerm=${encodeURIComponent(mint)}&limit=5&offset=0&sort=market_cap&order=DESC&includeNsfw=true`);
  const coin = (Array.isArray(found) ? found : found?.coins || []).find((c) => c?.mint === mint);
  if (!coin) return null;
  return {
    mint: coin.mint,
    name: coin.name?.trim(),
    symbol: coin.symbol?.trim(),
    description: truncate(coin.description, 1500),
    twitter: coin.twitter || null,
    telegram: coin.telegram || null,
    website: coin.website || null,
    createdAt: coin.created_timestamp || null,
    replyCount: coin.reply_count ?? null,
    isComplete: Boolean(coin.complete),
  };
}
