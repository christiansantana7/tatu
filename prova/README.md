# Proven in Lean

Part of Tatu is written by [Lean 4](https://lean-lang.org), from definitions that were proven first. `Gera.lean` turns them into [`src/core/provado.js`](../src/core/provado.js), the file the extension runs.

## The signature

Your key signs in one place only, and the bytes it signs come from one function, `paraAssinar`, written by Lean. It takes the order the JavaScript built and what you asked for. If anything is off, it returns nothing, and nothing gets signed. Proven:

- What was approved is what gets signed: the bytes can only be read back as that one order.
- Only you sign, and every instruction is of a known kind.
- What goes into the swap is never more than you pressed. All the SOL transferred, added up, fits in your amount, the 1% fee and the network cost.
- SOL only goes to your own wrapped SOL account, your own cashback vault, our fee wallet or a known tip address, always written in full.
- Taking money out of the cashback vault has one destination: your own wallet.
- Nobody gets power over your coins: transferring them, approving someone else or changing the owner does not pass.

## The rest

Also proven, for every possible input:

- One press never sends both orders, ours and Axiom's, and never sends ours twice.
- A full press on a buy or sell button never disappears in silence: our order goes out, or Axiom gets the press, or you are told.
- The fee is 1% of the order. What stays with us, added up over all your orders, never goes above the share you were shown, nor above 0.25% of what you trade, whatever the server says. The rest is in your vault.
- The minimum you accept respects the slippage you chose.
- A buy never promises more coins than the market has, and buying then selling right away never shows up as profit.
- Clicking the OG cell only opens the coin the server confirmed as the OG.

What is **not** proven: that the page was read correctly, that it is the right coin, what the swap programs do inside, that the server picked the right OG, or how the network behaves. That is plain JavaScript, covered by tests. The two items about a press also assume that Axiom only sends an order from a press or a click that reaches it.

The promises are written in full in `Audita.lean`. To check everything yourself, with Lean 4.36.0 and Node installed:

```
bash prova/prova.sh
```

It rebuilds the proofs, rejects any shortcut (`sorry`, extra axioms), rewrites `provado.js` and compares it with the one in the repo, then asks the extension and the proven definitions the same 650,000 questions, real orders included. `node prova/quebra.mjs` puts 25 mistakes in on purpose and shows that each one is caught.
