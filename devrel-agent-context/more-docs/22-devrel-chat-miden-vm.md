# DevRel Chat: Miden VM as Triton Fallback
**Date:** May 12, 2026
**Topic:** Pragmatic path to Chipnet ZK demo — Miden VM (~33KB proofs) as a stepping stone while Triton VM is being set up.

## Chat Log

**[5/12/2026 1:57 PM] Adaptive Blocksize Limit:**
Hey antony

**[5/12/2026 1:57 PM] Adaptive Blocksize Limit:**
If you can't fit triton VM

Here is quick solution

https://github.com/0xMiden/miden-vm

**[5/12/2026 1:58 PM] Adaptive Blocksize Limit:**
min. proof: ~33KB

**[5/12/2026 1:58 PM] Adaptive Blocksize Limit:**
It will fit

**[5/12/2026 1:58 PM] Adaptive Blocksize Limit:**
Its bad for priavcy but it will fit until you try with triton VM which is harder but its the best

**[5/12/2026 2:05 PM] Antony | bchintents:**
That's actually a really smart pragmatic path. Miden gives us a working Chipnet demo fast — 33KB fits inside the 100KB BCH tx limit with tons of headroom. We can use it to prove the full intent settlement flow on-chain while we finish setting up Triton in parallel.

The privacy trade-off is acceptable for a testnet proof of concept — what we're proving is solver execution on EVM, not shielding user data. The BCH covenant verifier logic (OP_BEGIN loops, BigInt field math) is the same either way.

Triton remains the production target — pure transparent cryptography, no trusted setup, post-quantum. But you're right that trying to ship a Chipnet demo AND install Triton from scratch at the same time is too much at once. Miden first, Triton for mainnet. Thanks for the nudge.

**[5/12/2026 2:05 PM] Adaptive Blocksize Limit:**
[continues...]
