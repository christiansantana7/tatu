# Tatu

A Chrome extension. You press Axiom's own Buy and Sell, and the order goes out by another route, without its 1% fee.

**Get it at [tatu.run](https://tatu.run).** If Tatu takes a fee, the site says how much and the extension shows it before you pay.

Tatu is Portuguese for armadillo: it goes under the toll.

Axiom does not authorize programs that change its site and can suspend accounts. Use it at your own risk. Tatu is not affiliated with Axiom.

## The key is yours, and only yours

- The private key goes into your Chrome and never to the server. The server only gets the order, already signed.
- `src/ext/chaveiro.js`: Chrome holds the trading key and it can only sign. Asking to export it fails, even for this code.
- `src/core/cofre.js`: the copy you can view is encrypted. If you set a password, only the password opens it.
- `src/ext/custodia.js`: every request the extension makes to the internet goes through here. If it carries a key, it does not leave.

What this does not protect you from: trading does not ask for a password, so anyone using your Chrome can buy and sell, and a virus that reads Chrome's files can reach the key. Use a wallet just for trading.

## MEV protection and Turbo

- Every order carries a free mark: Jito refuses any bundle that puts someone in front of you. It does not stop a sandwich made outside a bundle.
- MEV Mode on your Axiom preset is respected. Reduced only uses routes that skip validators flagged for sandwiching. Secure only uses Jito.
- P3 is Turbo: the order pays the whole priority and bribe you set there when other people are trading the same coin right now. With nobody around, it goes out cheap.

## What is in here

- `src/core`: markets, order building and the vault.
- `src/ext`: the extension.
- `src/lore`: reads public data about a coin (DexScreener, pump.fun, X, Rugcheck).
- `supabase`: the AI research, which runs on Supabase. The Claude API key lives there, never in the extension.
- `testes/cofre-dentro.mjs`: tests the vault from the inside. Run it with `node testes/cofre-dentro.mjs`, nothing to install.
- `testes/confere-servidor.mjs`: hands the extension bad orders, as a hacked server would, and checks that none gets signed.
- `testes/og.mjs`: checks the labels among coins with the same ticker and name: OG for the oldest, Principal for the highest market cap.
- `testes/ia.mjs`: checks the AI research: who gets in, the spending limits, and that the key never comes back. It uses a fake API, so it costs nothing.

The names in the code and its comments are in Portuguese.

## The AI research

People who use Tatu install nothing extra and never see a key. Anything inside an extension can be read by whoever installs it, so the API key stays on Supabase. The extension sends only the coin's address and the person's access code; the function reads the public data, writes the request to Claude and sends the answer back.

Everything is managed in the Supabase dashboard:

- **The key**: Edge Functions, Secrets, `ANTHROPIC_API_KEY`.
- **Who can use it**: the `pessoas` table. One row per person: the code from their invite (at least 8 characters) and a different name for each. Deleting the row cuts that person off right away.
- **Limits**: the `limites` table, in dollars: per day in total, per person per day, and per deep research. The day turns at midnight UTC.
- **Spending**: the `gastos` table, per day and person. It is an estimate from the published prices, so set a spending limit in the Claude Console too.

A coin already researched is shared for 12 hours at no cost.

On the free plan a function runs for at most 150 seconds, so the deep research makes up to 3 web searches and closes the report before time runs out. A free project with little use for 7 days is paused, and has to be resumed in the dashboard.

To publish: apply `supabase/migrations`, then deploy `supabase/functions/pesquisa` with JWT verification off (the function checks the access code itself).

## Build

`npm install` and `SERVIDOR=... ACESSO=... DEMO=... node constroi.mjs`. Pass the address of the AI function in `IA`: `https://<project>.supabase.co/functions/v1/pesquisa`. The server that hands the order to the network is not here, and neither is its address. The check of where the creator fee goes (`fee-check.js`) is not here either: it has to be in `../achador-og-20261227/extensao/src/background/` for the build to finish.
