# Internal Chat Log 003 — Proof Generation Timing: When Does the Solver Prove?
**Date:** May 18, 2026
**Series:** Internal Architecture Discussions
**Topic:** Clarifying when the Miden STARK proof is generated relative to the fill transaction submission.

---

## Chat Log

**[Antony]:**
Also, how my solver works is that it automatically generates proof at the moment that it submits the transaction for filling the order, right?

**[Claude]:**
No — the proof is generated *after* the fill transaction is already confirmed on-chain, not at the moment of submission.

**The actual order:**

```
Step 1 — sendBCHDirect()          → BCH tx broadcast & confirmed on-chain
                                     intent.status = 'DEST_FILLED'
                                     intent.destFillTx = txId  ← the real BCH txid

Step 2 — starkProver.generateProof(intent.destFillTx, ...)
                                   ← proof takes the CONFIRMED txid as input
                                     intent.status = 'GENERATING_PROOF'

Step 3 — claimSourceEVMStark()    → submits proof to Sepolia IntentStarkHTLC
                                     intent.status = 'COMPLETED'
```

See `EVMBCHRelayerCore.ts:231–281`.

**Why it has to be this way:**

The Miden proof is a proof *of a specific BCH transaction* — it takes the real `txId` as a public input. That's what `intent.destFillTx` is at line 269. You can't generate the proof before the transaction exists, because the proof content commits to that transaction's hash.

The sequence must be:
1. **Send BCH first** → get a real, confirmed `txId`
2. **Feed that `txId` into Miden** → generate proof that "this tx happened and paid the right amount to the right address"
3. **Submit proof to EVM** → claim the escrow

If you tried to generate the proof before submitting, you'd have no `txId` to prove. The proof would be over a hypothetical transaction.

**What this means for the double-fill problem:**

This makes Scenario 2 (two solvers racing) even more expensive — both solvers:
1. Send real BCH → both succeed, user gets paid twice
2. Both run `starkProver.generateProof()` → real compute time and cost
3. Only one can claim the EVM escrow

The losing solver burned BCH **and** burned proof generation compute. That's the full economic exposure from the race condition.

---

## Key Takeaways
1. Proof generation is always sequential after the fill tx — txId must exist first because it's a public input to the Miden program.
2. The solver cannot pre-generate a proof speculatively before sending.
3. This is intentional: the proof's semantic value is "I sent this specific transaction" — without a real tx there's nothing to prove.
4. The `GENERATING_PROOF` status in `intent.ts` marks this async window between fill and claim.
5. The 3-minute timeout in `StarkProverService.ts:144` (`execAsync timeout: 180_000`) is the hard ceiling for proof generation.

---

**Related files:**
- `bsc-bch-server/src/services/EVMBCHRelayerCore.ts:231–281` — fill → proof → claim sequence (EVM→BCH)
- `bsc-bch-server/src/services/EVMBCHRelayerCore.ts:375–393` — fill → proof → claim sequence (BCH→EVM)
- `bsc-bch-server/src/services/StarkProverService.ts:65–163` — `generateProof()` implementation
- `bsc-bch-server/src/types/intent.ts:60` — `GENERATING_PROOF` status definition
