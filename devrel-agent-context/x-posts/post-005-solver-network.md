### Post #005 — Solver Network: Open for Business
- **Date:** TBD
- **Type:** Long-form
- **Status:** 📝 Draft
- **Links:** Solver Docs (https://docs.intentsprotocol.xyz/solver-setup)

**Content:**

The BCH Intents protocol carries **ZERO** native fees. 

So how do you make money? You run a Solver. 🕵️‍♂️📈

Our intent-based architecture relies on a decentralized network of professional market makers (Solvers) to fill user orders using Just-In-Time (JIT) liquidity. 

**The Economics:**
Users sign an intent with a Dutch Auction price curve (e.g., "I want at least 0.9 BCH for my 500 MUSD"). 
As the auction decays, the spread between the market rate and the user's acceptable price widens. 
The first Solver to execute the swap pockets that spread as pure profit.

Since the protocol extracts zero fees, Solvers keep 100% of the spread. No impermanent loss. No idle capital.

The `@bch-intents/sdk-core` has everything you need to spin up a bot, monitor the Nostr intent pool, and start filling orders automatically today.

Read the Solver setup guide and start earning: 
https://docs.intentsprotocol.xyz/solver-setup 🟢🤖
