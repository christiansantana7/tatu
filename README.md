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
- `testes/cofre-dentro.mjs`: tests the vault from the inside. Run it with `node testes/cofre-dentro.mjs`, nothing to install.
- `testes/confere-servidor.mjs`: hands the extension bad orders, as a hacked server would, and checks that none gets signed.
- `testes/og.mjs`: checks the labels among coins with the same ticker and name: OG for the oldest, Principal for the highest market cap.

The names in the code and its comments are in Portuguese.

To build: `npm install` and `SERVIDOR=... ACESSO=... DEMO=... node constroi.mjs`. The server that hands the order to the network is not here, and neither is its address. The search for the original coin and its creator uses code from another repository (`lucasmsdev/ext-search-lore`), which has to sit next to this one for `node constroi.mjs` to finish.
