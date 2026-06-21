Based on the DevRel's question and the `01-project-overview.md` document, they are confusing our *future optimizations* with our *current working MVP*. 

Here is exactly how you can respond to clarify this.

---

### Option 1 (Direct & Technical - Best for Telegram)

"Ah I see why you're confused! We are actually using the *current* 2023 primitives (CashTokens + Introspection) for the public beta. The protocol works beautifully on mainnet right now.

What we talked about regarding the 2026 upgrade (P2S, OP_BEGIN, OP_Invoke) are **future optimizations**. 

Right now we compile our covenants to P2SH32 and use linear price decay for the Dutch Auctions, which works perfectly today. When the May 2026 CHIPs activate, our contracts will become massively more byte-efficient (using P2S) and we'll upgrade the auction math to exponential curves using OP_BEGIN. But we aren't waiting for 2026 to launch!"

---

### Option 2 (Slightly Shorter / Punchier)

"Good question! But nope, the public beta is running on the current mainnet primitives (CashScript v0.12.1 using 2023 introspection opcodes). 

Our current Dutch Auction and HTLC contracts run perfectly right now using standard P2SH addresses and linear price decay math. 

The 2026 primitives (P2S, loops, big ints) are our *optimization roadmap*. When they activate, our covenants will drop in byte-size and we'll unlock complex exponential auction curves. But the core protocol is ready for mainnet today! 🚀"

---

### Key points you are clarifying for them:
1. **MVP vs Roadmap:** The core architecture works *today* on existing mainnet primitives.
2. **Current Implementation:** You are currently using **P2SH32** addresses to encode the covenant state and linear math for the Dutch Auction.
3. **2026 Upgrades:** The upcoming opcodes like `P2S` (Pay-to-Script) and `OP_Invoke` will just make the contracts *smaller* and *cheaper* (byte-efficient), and allow for more complex math (exponential decay), but they are not required for the protocol to function now. 
