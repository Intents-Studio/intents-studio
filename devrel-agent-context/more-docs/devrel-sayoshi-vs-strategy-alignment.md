# Sayoshi Audit vs DevRel Strategy: Permissionless Design Alignment

This document maps Sayoshi Nakamario's audit findings to the DevRel strategy conversations, showing how the security fixes align with the broader protocol design philosophy.

---

## The Core Design Tension: Open Access vs Security

| Topic | Sayoshi's Perspective (Security) | DevRel's Perspective (Strategy) | Resolution |
|-------|--------------------------------|-------------------------------|------------|
| **Permissionless fill()** | Risk: anyone can call it, no whitelist | Feature: open competition drives fair pricing | Keep permissionless, constrain inputs |
| **No bonding/staking** | Means no economic penalty for bad actors | Means zero barrier to entry for new solvers | Covenant enforcement replaces slashing |
| **Multiple solvers** | More potential attack vectors | More competition = better prices | Dutch Auction game theory handles this |
| **3rd-party UTXO drain** | Critical vulnerability | N/A (wasn't discussed pre-audit) | Fixed with `tx.inputs.length == 2` |

## How Sayoshi's Fixes Strengthen the DevRel Narrative

### 1. "Covenant Enforcement, Not Economic Security" — Now Proven
DevRel has been pitching that covenants enforce correctness at the opcode level, replacing slashing/bonding. Sayoshi's audit actually **validated this claim** by testing the boundaries. The fixes make the covenant enforcement airtight:
- Can't drain 3rd-party UTXOs (input count guard)
- Can't manipulate pricing via block numbers (timestamp guard)
- Can't underpay the maker (output amount checks)

### 2. "Shared Liquidity Moat" — Unaffected
The SDK/intent pool architecture (see `devrel-feedback-shared-liquidity.md`) is not impacted by these fixes. Frontends still route through the SDK, solvers still compete on the same pool. The fixes are purely on-chain hardening.

### 3. "Frontend-Bundled Model" — Actually Safer Now
DevRel's "Frontend-Bundled Model" (see `devrel-feedback-solver-incentives.md`) where each frontend bundles a solver is now **more trustworthy**. A malicious frontend can no longer exploit the fill() mechanism to drain user funds via extra inputs.

---

## Key Talking Points for Future Conversations

When discussing with auditors, DevRel, or investors:
- **"Permissionless by design, constrained by covenant"** — anyone can fill, but the tx structure is locked down
- **"Sayoshi's audit confirmed our covenant-enforcement model works"** — the fixes were additive hardening, not architectural changes
- **"UniswapX with opcode-level enforcement"** — the THORChain comparison is common but misleading; CashScript covenants give us something THORChain doesn't have (Script-level rejection of invalid fills)
