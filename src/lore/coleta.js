import { resolveToken, findRelatedTokens } from './dexscreener.js';
import { getPumpFunCoin } from './pumpfun.js';
import { describeTwitterLinks } from './twitter.js';
import { getHolderSummary } from './rugcheck.js';

function isTwitterUrl(url) {
  return /^https?:\/\/(?:www\.|mobile\.)?(?:x|twitter)\.com\//i.test(url || '');
}

function guessSolanaMint(page, token) {
  if (token?.chain === 'solana') return token.tokenAddress;
  if (page.chain && page.chain !== 'solana') return null;
  return page.mintHint || null;
}

// Gathers everything public about the token before the AI reads it, so it starts from facts.
// Holder data comes back as a separate promise: the quick summary doesn't wait for it.
export async function collectContext(page, onStep) {
  onStep('reading the coin on DexScreener…');
  const token = await resolveToken(page);
  const holders = getHolderSummary(guessSolanaMint(page, token)).catch(() => null);

  const dexTwitterUrls = (token?.socials || []).filter((s) => s.type === 'twitter' || isTwitterUrl(s.url)).map((s) => s.url);
  const nameHint = token?.name || page.titleHint?.name || null;
  const symbolHint = token?.symbol || page.titleHint?.symbol || null;

  onStep('reading the linked X and coins with the same name…');
  const [pumpFun, dexTwitter, relatedTokens] = await Promise.all([
    getPumpFunCoin(guessSolanaMint(page, token)),
    dexTwitterUrls.length ? describeTwitterLinks(dexTwitterUrls) : [],
    nameHint || symbolHint
      ? findRelatedTokens({ name: nameHint, symbol: symbolHint, tokenAddress: token?.tokenAddress || page.mintHint || page.address })
      : [],
  ]);

  const name = nameHint || pumpFun?.name || null;
  const symbol = symbolHint || pumpFun?.symbol || null;

  // Only X links registered for the token (DexScreener, then pump.fun). Links on the page are never used:
  // they include the logged-in person's own profile.
  let twitter = dexTwitter;
  if (!dexTwitterUrls.length && isTwitterUrl(pumpFun?.twitter)) {
    twitter = await describeTwitterLinks([pumpFun.twitter]);
  }

  const context = {
    chain: token?.chain || page.chain || null,
    addressFromUrl: page.address,
    name,
    symbol,
    token,
    pumpFun,
    twitter,
    websites: [...new Set([...(token?.websites || []), pumpFun?.website].filter(Boolean))].slice(0, 5),
    telegram: [...new Set([pumpFun?.telegram, ...(token?.socials || []).filter((s) => s.type === 'telegram').map((s) => s.url)].filter(Boolean))],
    relatedTokens,
  };
  return { context, holders };
}
