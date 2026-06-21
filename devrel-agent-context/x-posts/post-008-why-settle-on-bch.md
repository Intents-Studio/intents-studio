# Post #008 — Why Settle on Bitcoin Cash?
- **Date:** TBD
- **Type:** Thread / Educational
- **Status:** 📝 Draft
- **Links:** Docs (https://docs.intentsprotocol.xyz/)

**Content:**

1/ Everyone is talking about cross-chain intent protocols, but nobody is talking about the foundation they're built on.

If your settlement layer is flawed, your entire architecture is vulnerable. 

Here is why Bitcoin Cash (BCH) is the ultimate settlement engine for Intents. 👇

2/ **The State Problem**
EVMs were designed to be global state machines. When you interact with an AMM or intent protocol on Ethereum, you are competing against everyone else for the same state. 

This creates a massive attack surface for MEV extractors to front-run and sandwich your trades.

3/ **Stateless Execution**
BCH is a UTXO chain. A UTXO doesn't care about global state. It only cares about the mathematical conditions required to unlock it. 

When you sign a swap intent on BCH, you lock your order in an isolated mathematical vault (a Covenant). There is no shared state. There is no MEV sandwiching. Your exact price is enforced.

4/ **Parallel Processing**
Because UTXOs are isolated, settlement on BCH is inherently parallel. 

A network of Solvers can fill thousands of individual intents simultaneously without any transaction colliding or reverting due to state changes. 

5/ **The JIT Liquidity Advantage**
BCH acts purely as an arbiter of truth. We don't use honeypot liquidity pools (AMMs). 

Solvers discover the best prices off-chain on platforms like Solana or Binance, and then execute trustless, atomic swaps against the BCH covenant. JIT liquidity means zero impermanent loss and zero idle capital.

6/ **Zero-Knowledge Ready**
With the May 2026 upgrade introducing BigInts and expanded VM limits, BCH becomes a native STARK-verification engine.

You can settle a complex multi-hop trade executed on another chain by simply submitting a compact cryptographic proof to BCH. No oracles. No centralized relayers. Just pure math.

7/ **Infinite Scalability**
On Ethereum, storing data (calldata) is incredibly expensive.

With BCH's TxV5 (Read-Only Inputs), a single ZK proof can be referenced by hundreds of intent UTXOs simultaneously without paying for the bytes twice. Settlement overhead trends toward zero.

8/ The future of cross-chain liquidity isn't another generalized L2 with a centralized sequencer. 

It is a stateless, decentralized, and mathematically pure settlement layer. 

We are building it today. 🟢

Build with us: https://docs.intentsprotocol.xyz/
