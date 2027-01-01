# Tatu

A Chrome extension. You press the Buy and Sell of Axiom or GMGN, and the order goes out by another route. Tatu takes the same 1% and gives 80% of it back.

**Get it at [tatu.run](https://tatu.run).** The site and the extension say what comes back and what you pay, before you pay it.

Tatu is Portuguese for armadillo: it goes under the toll.

Axiom and GMGN do not authorize programs that change their sites and can suspend accounts. Use it at your own risk. Tatu is not affiliated with either.

## What works without a key

Install it, open any coin on Axiom and look at Token Info:

- **The story**: one line on what the coin is about and who posted it. AI writes it from the linked post, the site and the picture, so it can be wrong. "Not official" means the people in the story have nothing to do with the coin.
- **OG**: the oldest copy that migrated, paid Dexscreener and still has about $5K in the pool. **Main** is the one with the highest market cap.
- **The percentage**: the chance that people pick this coin over its copies in the next 3 hours.

- **Fake pump coins**: the address ends in pump, but the coin was not launched on pump.fun. The bonding curve of a real one has an address anyone can compute, so the check is exact. A red row says how much of the supply is still in the launch vault, how much was already taken out, and how many other coins the same key emptied. In Pulse, a red FAKE tag shows up before the click. A real pump.fun coin can still rug: this only tells you the address is not lying.
- **Fake trades**: how many of the last trades come from wallets run by the same keys, made to look busy. It only shows up when the chain proves it: one key signs with many buyers, pays for their buys seconds before, or keeps the coins they bought, and works for that coin only. Apps that pay fees for real users are not counted.
- **Proxima**: wallets run through Proxima, a tool that launches and trades with many wallets at once. It takes a cut of every trade in a separate payment, to an address only that wallet uses, so the proof is on chain. Tatu counts a wallet only when that payment closes to the last lamport. Some of those wallets may be traders, not the launcher. When nothing shows up, nothing was proven, which is not the same as clean.
- **Hidden hand**: many wallets, one hand. It only shows up when the chain proves it: a wallet sold, and the money went straight into an account that belonged to the next one, which bought the coin with it. Every bubble on the map opens its transaction. When nothing shows up, nothing was proven, which is not the same as clean.

The key is only needed to trade through Tatu.

## Cashback

1% leaves each order, and most of it is yours.

- Your part goes straight to a vault on chain, inside the order itself. The vault is an address made from your own wallet, so only your key takes money out of it. We never hold it.
- Orders take turns. One order pays your vault, another pays Tatu, and the count stays on your computer. What stays with us never goes above the share you were shown. That is proven in Lean, and your key refuses to sign anything else.
- It waits there until you press Claim on the Tatu icon. No minimum, no deadline. In Settings, Cashback, you can have it claimed by itself every time it reaches the amount you pick. Neither goes through our server. The network charges 0.00001 SOL for each claim.
- A claim empties the vault, and Solana closes empty accounts. An order too small to open it again goes out with no fee at all. Today that is anything under 0.033 SOL.
- No Tatu anymore? The Solana CLI opens the vault with your key:

```
solana transfer YOUR_WALLET ALL --from your-key.json --fee-payer your-key.json \
  --derived-address-seed tatu-cashback \
  --derived-address-program-id 11111111111111111111111111111111
```

## Send it to a friend

Every wallet has its own link, ready on the Tatu icon. Nobody signs up. The link is made from the address of your cashback vault, so it is the same after you reinstall.

- Of the 1% of whoever comes by it, 80% goes back to them, 10% drops into your vault and 10% stays with Tatu. That is the split today, and the extension always shows the current one.
- Our server only learns the address of your vault when you press Copy. It keeps that and nothing else, to know where your part goes.
- Using your own link does not count. To check that, a copy that came by a link tells the server its own vault addresses. The server compares them and does not keep them.

## On GMGN

Click the icon and choose "Use it on GMGN too". The next page says what GMGN's terms say, and then Chrome asks for that one site. The green label shows up on Instant Trade and on the trade panel, for Solana coins. Limit orders, strategies, paying with USDC and other chains stay with GMGN, and the label says so. The orders come from the wallets you select there, so each one needs its key here. GMGN lets you download a key only once: keep the file.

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

## Your own connection

Prices, balances and holders are read by your own browser, straight from the Solana network (`src/ext/propria.js`). If that fails, Tatu's server reads for you and the buttons keep working. Orders always go out through the server, already signed.

## What is in here

- `src/core`: markets, order building and the vault.
- `src/ext`: the extension.
- `testes/cofre-dentro.mjs`: tests the vault from the inside. Run it with `node testes/cofre-dentro.mjs`, nothing to install.
- `testes/confere-servidor.mjs`: hands the extension bad orders, as a hacked server would, and checks that none gets signed.
- `prova/`: the parts that touch money, written and proven in Lean 4. What your key signs comes out of there: only you sign, the swap never takes more than you pressed, and SOL only goes to your own account, your own cashback vault, our fee wallet or a known tip address. `prova/README.md` says what is proven, what is not, and how to check it yourself.

The names in the code and its comments are in Portuguese.

To build: `npm install` and `SERVIDOR=... ACESSO=... DEMO=... node constroi.mjs`. The server that hands the order to the network and writes the stories is not here, and neither are its address and its keys: if a key ever ends up in the package, the build deletes it and stops. The search for the original coin and its creator uses code from another repository (`lucasmsdev/ext-search-lore`), which has to sit next to this one for `node constroi.mjs` to finish.
