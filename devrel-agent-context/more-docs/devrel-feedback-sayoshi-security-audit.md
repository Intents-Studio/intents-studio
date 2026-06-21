# DevRel Feedback & Strategy: Sayoshi Security Audit

Sayoshi Nakamario (referred by @fxcfg) performed a focused security review of the CashScript swap contracts. His findings were high-quality and actionable — both issues were fixed immediately.

---

## 1. Finding: tx.locktime Dual Interpretation
**What he said:** *"tx.locktime is a blocknumber if the number is < 500,000,000 and considered a unix timestamp if above that"*

**Why this matters:**
Our Dutch Auction price decay and Limit Order expiry checks both use `tx.locktime` as a clock. Without the `>= 500000000` guard, a resolver could set `nLockTime` to a block height (e.g., `800000`) and the contract would compute a completely wrong price or bypass expiry checks.

**Fix Applied:** `require(currentTime >= 500000000)` in both contracts.

## 2. Finding: Permissionless fill() — 3rd-Party UTXO Drain
**What he said:** *"there is no whitelist for calling fill()... if a 3rd input is included (e.g. Maker, Resolver, UserB) then the UserB utxo could be drained"*

**Why this matters:**
The contracts only enforced output constraints (maker gets paid, resolver gets tokens). They didn't constrain inputs — meaning any number of UTXOs could be bundled into the fill transaction. A malicious frontend acting as both Maker and Resolver could bundle a victim's UTXO to fund the trade.

**Fix Applied:** `require(tx.inputs.length == 2)` in both contracts. Only the covenant UTXO + resolver UTXO are allowed.

**Design Choice (Permissionless by Design):**
Sayoshi noted this was "a personal design choice." We chose to keep `fill()` permissionless (no whitelist — anyone can be the resolver) because:
- **Decentralization:** Permissionless resolvers = organic growth of the solver network
- **Game Theory:** Dutch Auction competition forces solvers to execute at fair prices
- **DevRel Strategy Alignment:** The "Frontend-Bundled Model" (see `devrel-feedback-solver-incentives.md`) relies on anyone being able to run a solver

The `tx.inputs.length == 2` guard closes the drain vector while preserving permissionless access.

## 3. Architecture Clarification: THORChain Comparison
**What he asked:** *"Is the overall design a thorchain-like system where 'resolver nodes' monitor multiple blockchains?"*

**Our Response:**
Similar "off-chain watchers, on-chain settlement" pattern, but three key differences:
1. **Permissionless resolvers** — no bonding/staking (vs THORChain's RUNE bond)
2. **JIT liquidity** — resolvers deploy from their own wallets (vs THORChain's AMM pools)
3. **Covenant enforcement** — Script-level validation (vs THORChain's economic slashing)

Closer analogy: **UniswapX / CoW Protocol**, but on UTXO chains using CashScript covenants + HTLCs.

---

### Commits
- **contracts-bch-swap:** `c661ce0` — [GitHub](https://github.com/Intents-Swaps/contracts-bch-swap)
- **cashtoken-relayer:** `00b5fb7` — [GitHub](https://github.com/Intents-Swaps/cashtoken-relayer)

### Impact
- Relayer `DutchAuctionExecutor.ts` updated: single funding input, locktime assertion
- All 7 contract tests pass
- Frontend: no changes needed (calls relayer API, doesn't build fill txs)
