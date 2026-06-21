# Internal Chat Log 001 — ZK Flow: Can the Solver Send to a Contract Instead of the User?
**Date:** May 18, 2026
**Series:** Internal Architecture Discussions
**Topic:** Whether the ZK flow supports a "safety deposit box" covenant pattern instead of direct solver-to-user sends.

---

## Chat Log

**[Antony]:**
Now I want you to show me if the ZK flow — if the solver can send to a contract instead of sending direct to user address — using ZK to verify, why not send to a contract address or like a safety deposit box that triggers transfer as we prove, or does this not work like that?

**[Claude]:**
The "safety deposit box" pattern already exists in the protocol — but only in one direction.

**What already exists: BCH → EVM**

The `StarkVerifierFRIPhaseB` covenant IS the safety deposit box. The user locks BCH in it. Nobody gets that BCH without a valid Miden FRI proof. The solver can only claim it by running the full FRI fold check on-chain. This is working on Chipnet.

```
User locks BCH in StarkVerifierFRIPhaseB covenant
         ↓
Solver sends USDT/ETH to user on EVM
         ↓
Solver claims BCH covenant only by providing valid Miden FRI proof
```

**The direction being asked about: EVM → BCH**

The current flow is:
```
User locks USDT on Sepolia (IntentStarkHTLC)
         ↓
Solver sends BCH DIRECTLY to user's address  ← no covenant, solver bears risk
         ↓
Solver generates Miden proof of BCH send tx
         ↓
Solver claims Sepolia escrow with ZK proof
```

**Why the covenant pattern isn't used here**

The blocker is: what would gate the BCH release from the covenant? For the safety deposit box to work EVM → BCH, the user needs to provide something to claim the BCH from the covenant. Options:

| Gate mechanism | What user provides | Problem |
|---|---|---|
| Hash preimage | HTLC secret | Already exists — CrossChainHTLC does this |
| Signature only | Their pubkey sig | No ZK involved, anyone can claim |
| ZK proof of EVM lock | Miden proof that Sepolia IntentStarkHTLC contains their order | Requires a Miden program that parses/verifies EVM state — much heavier proof |

The third option is the "full trustless" version. But verifying EVM state inside a Miden program that then gets verified on BCH is a two-layer ZK circuit — Phase C territory.

**The clean architecture if you want it:**

```
1. User locks USDT on Sepolia
2. Solver generates Miden proof P₁ that the EVM lock is valid
3. Solver locks BCH in covenant parameterized by hash(P₁'s program + EVM order ID)
4. User claims BCH by submitting P₁ (proves the EVM lock they created)
5. Solver claims Sepolia escrow after BCH is claimed
```

This is architecturally cleaner (no solver counterparty risk on BCH leg) but requires a Miden program that reads/verifies Sepolia RLP transaction data. BCH Script can run the FRI verifier on any Miden program — so the covenant layer is already capable of it. The question is whether writing that Miden EVM-state program is feasible and keeps proof size manageable.

**Bottom line:**

The instinct is correct and the pattern is architecturally sound. It isn't done in the EVM→BCH direction right now because:
1. The EVM side already has the escrow (IntentStarkHTLC) — solver risk is acceptable
2. Building a Miden program that verifies EVM state is significant additional engineering
3. The HTLC version (CrossChainHTLC) already solves the same trust problem without ZK

The path to fully trustless both directions: write a Miden program that verifies an EVM lock transaction, run it through the existing FRI covenant infrastructure. The BCH covenant layer is already capable of it.

---

## Key Takeaways
1. The "safety deposit box" pattern (covenant as escrow, ZK proof as key) already exists for BCH → EVM via `StarkVerifierFRIPhaseB`.
2. EVM → BCH direction uses direct send because the EVM escrow already guarantees solver payment — solver bears risk but has recourse.
3. Full trustless EVM → BCH (covenant gates BCH delivery) requires a Miden program that verifies EVM state — this is the Phase C roadmap item.
4. The FRI covenant verifier on BCH is already general-purpose — it can verify any Miden program, not just the current ones.

---

**Related files:**
- `bsc-bch-server/src/services/EVMBCHRelayerCore.ts` — EVM→BCH flow (lines 198–296)
- `bsc-bch-server/src/services/BCHService.ts` — `claimStarkCovenantFRIPhaseBFromProof()` (lines 691–826)
- `bsc-bch-server/src/services/StarkVerifierFRIPhaseBBuilder.ts` — covenant with FRI fold check + output binding
- `devrel-agent-context/miden-vm/03-flows.md` — flow diagrams
