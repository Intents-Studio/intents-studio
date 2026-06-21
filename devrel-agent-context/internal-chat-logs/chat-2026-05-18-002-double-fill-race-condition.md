# Internal Chat Log 002 — Double-Fill: Two Solvers Filling the Same Intent
**Date:** May 18, 2026
**Series:** Internal Architecture Discussions
**Topic:** What happens when two solvers try to fill the same transaction simultaneously, and how to solve it.

---

## Chat Log

**[Antony]:**
Tell me about a situation where 2 solvers fill the same transaction at the same time. How can we solve it?

**[Claude]:**
There are two very different scenarios here with different severity levels.

---

**Scenario 1: Same-chain fill (BCH covenant)**

Two solvers race to spend the same UTXO (LimitOrder or DutchAuction covenant).

What happens: BCH's UTXO model resolves it naturally. Only one transaction can spend a UTXO. The second solver's tx hits the network and gets rejected — they lose miner fees but nothing more.

This is fine. It's the same race condition any BCH wallet has. The loser retries on the next order.

---

**Scenario 2: Cross-chain fill (EVM → BCH) — the dangerous one**

Both solvers see the same user intent on Nostr. Both send BCH directly to the user's address. Both generate a Miden proof. But only **one EVM escrow exists** — only one solver can claim it.

```
Solver A: sends 0.01 BCH to user → generates proof → claims Sepolia escrow ✓
Solver B: sends 0.01 BCH to user → generates proof → Sepolia escrow already claimed ✗
```

Solver B has lost real BCH with no recourse. The user got double-paid. This is a real economic attack surface — exploitable by a bad user who broadcasts to multiple solvers and races them.

---

**What we currently have**

The `inFlight: Set<string>` in `EVMBCHRelayerCore.ts:37` only protects against the same relayer instance double-processing. It does nothing across two separate solver nodes.

The Nostr order book has zero coordination — it is pure publish/subscribe.

---

**Solutions (simplest to most trustless)**

**Option A — Commit-before-send (EVM side, eliminates economic risk)**

Add a `claimFill(intentId, solverAddress)` call to the EVM `IntentStarkHTLC` contract. Solver registers on-chain with a small bond before sending BCH. First to commit wins exclusive fill rights for a time window (e.g. 5 minutes). If they don't fill in the window, bond is slashed and intent reopens. This is how CoW Protocol and UniswapX handle it.

Tradeoff: adds one EVM tx per fill (gas cost), but eliminates economic risk completely.

**Option B — Soft reservation via Nostr (off-chain, no gas)**

Solver broadcasts a signed `kind: 30001` "fill-intent" event to Nostr with the intent ID and a short TTL (60s). Other solvers listening see the claim and skip that intent.

```typescript
// Solver A publishes:
{ kind: 30001, tags: [["d", intentId], ["solver", solverPubkey], ["expires", ts+60]] }
// Solver B sees it, skips intentId for 60s
```

Tradeoff: zero cost, but doesn't stop a malicious solver from ignoring reservations. Fine for a trusted solver set.

**Option C — Dutch auction on solver margin (economic alignment)**

The DutchAuction covenant already decays price over time. Flip this to also decay solver margin — fastest solver gets best margin. This doesn't prevent two solvers from filling, but reduces frequency of races.

**Option D — Single designated solver per intent (simplest for now)**

The relayer assigns each intent to exactly one solver based on a deterministic rule (e.g. `hash(intentId) % numSolvers`). No competition. Works when the solver set is small and trusted.

---

**Recommendation**

Current state: small trusted solver set (mostly internal). **Option B (Nostr soft reservation)** is the right call now — zero cost, zero infra, add a `kind: 30001` claim event to `NostrRelayerClient.ts` and a corresponding filter in the polling loop.

When opening fills to permissionless solvers: **Option A (EVM commit-before-send)** is required. That's the only design with slashable guarantees that eliminates the "solver B loses BCH" scenario completely.

---

## Key Takeaways
1. BCH UTXO model naturally prevents same-chain double-fills — the loser just loses fees.
2. Cross-chain double-fills (EVM→BCH direction) are a real economic attack surface — a bad user can cause two solvers to both send BCH and only one gets paid back.
3. `inFlight` Set only protects a single relayer instance, not a multi-solver environment.
4. Nostr soft reservation is the zero-cost fix for a trusted solver set.
5. EVM commit-before-send (with bond/slash) is the production-grade fix for permissionless solvers.

---

**Related files:**
- `bsc-bch-server/src/services/EVMBCHRelayerCore.ts:37` — `inFlight` Set (single-instance guard)
- `bch-intents-sdk/packages/sdk-order-book/src/nostr/NostrRelayerClient.ts` — no reservation logic
- `bch-intents-sdk/packages/sdk-contracts/src/LimitOrderSolver.ts` — fill tx builder
- `bch-intents-sdk/packages/sdk-contracts/src/DutchAuctionSolver.ts` — auction fill tx builder
