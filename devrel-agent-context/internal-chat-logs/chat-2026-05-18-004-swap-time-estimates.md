# Internal Chat Log 004 — Swap Time Estimates: BSC ↔ BCH Both Ways
**Date:** May 18, 2026
**Series:** Internal Architecture Discussions
**Topic:** End-to-end estimated swap completion times for BSC→BCH and BCH→BSC directions.

---

## Chat Log

**[Antony]:**
So what is the estimated time for BNB-BCH both ways?

**[Claude]:**
Based on the actual code — `pollIntervalMs: 5000` in `config.ts`, `timeout: 180_000` in `StarkProverService.ts`, and BCH/BSC block times — here's the breakdown for both directions.

---

**BSC → BCH**

```
Step                          Who        Time
─────────────────────────────────────────────────────────────
User locks USDT on BSC        user       ~3-5s (BSC block)
Solver polls & detects        solver     0-5s (pollInterval)
Solver sends BCH to user      solver     ~1-2s (tx broadcast)
  └─ txId available immediately — proof starts here
Miden proof generation        solver     ~30-90s (WSL miden-vm)
  (timeout ceiling: 180s)
Solver claims BSC escrow      solver     ~3-5s (BSC tx)
─────────────────────────────────────────────────────────────
Total                                    ~1.5 – 2.5 min
```

The BCH tx does **not** need to be confirmed before proof generation starts — the txId is available immediately after broadcast, and that's all the Miden program needs as input. So proof generation and BCH network confirmation run in parallel. The bottleneck is purely Miden.

---

**BCH → BSC**

```
Step                          Who        Time
─────────────────────────────────────────────────────────────
User locks BCH in covenant    user       broadcast instant
BCH tx confirmed (1 block)    network    ~2 min  ← main wait
Solver polls & detects        solver     0-5s
Solver creates BSC escrow     solver     ~3-5s (BSC tx)
  └─ destFillTx available — proof starts here
Miden proof generation        solver     ~30-90s
Solver claims BCH covenant    solver     ~1-2s (BCH broadcast)
─────────────────────────────────────────────────────────────
Total                                    ~3 – 4 min
```

BCH → BSC is slower because the solver won't trust the BCH lock until it has at least 1 block confirmation (~2 min). That's sequential with everything else.

---

**Summary**

| Direction | Estimated time | Bottleneck |
|---|---|---|
| BSC → BCH | ~1.5 – 2.5 min | Miden proof generation (~30-90s) |
| BCH → BSC | ~3 – 4 min | BCH 1-block confirmation (~2 min) + Miden proof |

---

## Key Takeaways
1. BSC → BCH is faster because BSC locks in ~3s (vs BCH's ~2 min blocks), and BCH confirmation is not on the critical path.
2. BCH → BSC is gated by BCH's ~2-minute block time — this is a fundamental property of the BCH network, not something the protocol can speed up.
3. Miden proof generation is the variable cost: ~30-90s on current hardware, hard ceiling 180s.
4. Poll interval (5s default) adds a small but real delay to detection at both ends.
5. Both directions are faster than traditional atomic swaps which require multiple confirmations on both chains before either party can proceed.

**Comparison to legacy HTLC (hashlock) mode:**
The HTLC path has no proof generation step but requires the user to actively reveal a secret on BCH, which introduces human interaction latency. The STARK path is fully automated once the user submits their initial lock.

**Config references:**
- `pollIntervalMs: 5000` — `bsc-bch-server/src/config.ts:20`
- `timeout: 180_000` — `bsc-bch-server/src/services/StarkProverService.ts:144`
- `source timelock: 7200s (2h)`, `dest timelock: 3600s (1h)` — `bsc-bch-server/src/config.ts:63–66`

---

**Related files:**
- `bsc-bch-server/src/config.ts` — poll interval and timelock config
- `bsc-bch-server/src/services/StarkProverService.ts` — proof generation with 180s timeout
- `bsc-bch-server/src/services/EVMBCHRelayerCore.ts` — full state machine for both directions
