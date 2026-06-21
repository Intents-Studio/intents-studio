# X (Twitter) Response: Fitting a STARK Proof (Aggregation + 2026 Upgrades)

The question was: *"can you fit a stark proof in a transaction?"*

Here is the ultimate, complete answer that combines:
1. Yes, it fits (100KB limit vs ~96KB proof).
2. The CashToken Aggregation lets you verify 400+ trades with that *single* proof.
3. The 2026 CHIPs (`OP_BEGIN`, `OP_MUL`, `P2S`) are what actually allow us to *verify* that proof on-chain.

---

### Option 1 (The Complete Picture - Best for Twitter)
Yes, easily! BCH supports ~100KB transactions, and a Triton VM zk-STARK is ~40KB-96KB. It fits today. 

But here is where it gets crazy:
1️⃣ With CashToken Aggregation, a Solver can batch 400+ cross-chain swaps and verify them all with ONE single STARK proof. 
2️⃣ With the May 2026 upgrades (`OP_BEGIN` loops & `OP_MUL` math), BCH covenants will be able to natively verify that proof on-chain. 

Massive L1 scalability is coming. 🔀🤯

---

### Option 2 (Technical & Structurally Focused)
Yes! A STARK proof (40-96KB) fits perfectly inside the 100KB limit of a BCH transaction.

But fitting it isn't the point—verifying it is. And making it scalable is even better. 

Using CashToken Cross-Address aggregation, a Solver can batch 400+ intents and verify them with ONE embedded STARK proof. And thanks to the upcoming 2026 CHIPs (specifically `P2S`, `OP_MUL`, and `OP_BEGIN`), the BCH VM will be able to verify that math natively on L1. 🧬 #BCH

---

### Option 3 (The "Short & Punchy" Future-Proof Angle)
Yes! A ~96KB STARK fits perfectly within the BCH 100KB tx limit today.

But the endgame is the May 2026 upgrade. 🗓️

Using the 2026 CHIPs (`OP_BEGIN`, `OP_MUL`, `P2S`) to verify the math, and CashToken Aggregation to batch 400+ intents into a single transaction, Solvers will be able to execute massive volume with zero relayers and a single proof. ⚡️
