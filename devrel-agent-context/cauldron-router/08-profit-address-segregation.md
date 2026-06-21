# Profit-Address Segregation

**Date**: 2026-05-24
**Files**: [`src/bot/DutchAuctionExecutor.ts`](../../cashtoken-relayer/src/bot/DutchAuctionExecutor.ts) · [`src/config.ts`](../../cashtoken-relayer/src/config.ts)
**Env var**: `RELAYER_PROFIT_ADDRESS`
**Constants of interest**:
- `PROFIT_OUTPUT_MIN_SATS = 546n` (dust floor for the profit slice)

---

## What this is

When the relayer fills an intent, the captured spread normally lands in the operating
wallet's change output, mixed with the relayer's working capital. That makes
P&L accounting a manual reconciliation job.

With `RELAYER_PROFIT_ADDRESS=bchtest:…` set, every fill emits an **additional output**
that locks the predicted-profit amount to that separate address. The operating wallet
keeps just enough sats to fund the next fill; profit accrues to a clean address that's
easy to audit, drain, or hold.

Zero protocol changes. Pure bookkeeping output. Off by default.

---

## How it's wired

### Startup ([`src/index.ts`](../../cashtoken-relayer/src/index.ts))

```ts
const PROFIT_POLICY = loadPolicy();
console.log(`[Policy] floor=${PROFIT_POLICY.minAbsoluteSats} sats / ${PROFIT_POLICY.minBps} bps …`);
if (!ENV.RELAYER_PROFIT_ADDRESS) {
  console.warn('[Policy] RELAYER_PROFIT_ADDRESS not set — profit will land in operating wallet (segregation off)');
}
// …
executorChipnet.setProfitAddress(ENV.RELAYER_PROFIT_ADDRESS ?? null);
executorMainnet.setProfitAddress(ENV.RELAYER_PROFIT_ADDRESS ?? null);
```

### Executor ([`DutchAuctionExecutor.ts`](../../cashtoken-relayer/src/bot/DutchAuctionExecutor.ts))

```ts
public setProfitAddress(address: string | null) {
  if (!address) { this.profitLockingBytecode = null; return; }
  const result = cashAddressToLockingBytecode(address);
  if (typeof result === 'string') {
    console.warn(`[Executor] Invalid profit address (${result}); segregation disabled`);
    this.profitLockingBytecode = null;
    return;
  }
  this.profitAddress = address;
  this.profitLockingBytecode = result.bytecode;
}
```

`cashAddressToLockingBytecode` from libauth gives the executor a 25-byte P2PKH
locking script for the address; it just slots into `tb.addOutput({ to, amount })`
like any other locking bytecode.

### Predicted profit comes from the router

The bot loop passes `quote.netProfitSats` into the executor via the `AuctionSolution`:

```ts
solution.predictedProfitSats = quote.netProfitSats > 0n ? quote.netProfitSats : 0n;
// …
const fillTxid = await executor.execute(solution);
```

The executor reads `solution.predictedProfitSats` and uses it as the **target size** of
the profit-address output.

---

## The `splitProfit` helper

Exported pure function at the bottom of `DutchAuctionExecutor.ts`:

```ts
export function splitProfit(
  change: bigint,             // total change available (post-fee, post-required-outputs)
  predictedProfit: bigint,    // from solution.predictedProfitSats
  profitEnabled: boolean,     // true iff this.profitLockingBytecode set
): { profitSlice: bigint; operatingChange: bigint }
```

Rules:

| Condition | profitSlice | operatingChange |
|---|---|---|
| `change ≤ 0` | 0 | 0 |
| `!profitEnabled` OR `predictedProfit ≤ 0` | 0 | `change` |
| `change − PROFIT_OUTPUT_MIN_SATS < PROFIT_OUTPUT_MIN_SATS` | 0 | `change` |
| otherwise | `min(predictedProfit, change − 546)` | `change − profitSlice` |

The two dust-floor checks guarantee:
- Operating change always retains ≥ 546 sats so it stays spendable
- Profit slice itself is ≥ 546 sats (no microscopic outputs)

If `predictedProfit > change − 546`, the slice gets clamped down — the operating output
keeps the minimum and the profit address takes whatever was actually realized. Defensive
against optimistic predictions.

---

## Where the output is added in the fill tx

There are TWO change paths in the executor, one per intent shape:

### BCH-buy (Token→BCH intent)

```ts
const change = relayerUtxoSatoshis - price - approxFee;
const { profitSlice, operatingChange } = splitProfit(change, predictedProfit, !!this.profitLockingBytecode);
if (operatingChange > 546n) tb.addOutput({ to: p2pkhLockingBytecode, amount: operatingChange });
if (profitSlice > 0n)        tb.addOutput({ to: this.profitLockingBytecode!, amount: profitSlice });
```

### Token-buy (BCH→Token intent)

More complex because the change UTXO may also carry token dust. The split tries to
honor profit-address segregation without breaking token conservation:

```ts
const satChange  = totalSatIn - requiredOut - actualFee;
const { profitSlice, operatingChange } = splitProfit(satChange, predictedProfit, !!this.profitLockingBytecode);

if (tokenChange > 0n) {
  // token-bearing change must include some BCH dust
  const tokenOutSats = operatingChange > 1000n ? operatingChange : 1000n;
  tb.addOutput({ to: p2pkhLockingBytecode, amount: tokenOutSats,
                 token: { amount: tokenChange, category: buyTokenCatRaw } });
  // ... profit slice math adjusted for any extra dust we bundled into the token output
  if (adjustedProfit > 0n) tb.addOutput({ to: this.profitLockingBytecode!, amount: adjustedProfit });
} else {
  if (operatingChange > 546n) tb.addOutput({ to: p2pkhLockingBytecode, amount: operatingChange });
  if (profitSlice > 0n)        tb.addOutput({ to: this.profitLockingBytecode!, amount: profitSlice });
}
```

The "bundle adjustment" handles the case where token change forces > operatingChange
sats into the token output (because tokens need dust BCH); the profit slice shrinks
accordingly to keep the tx balanced.

---

## Why this works inside the 2-input contract constraint

The covenant enforces `tx.inputs.length == 2` — covenant + 1 funding input. There is
**no constraint** on the OUTPUT count. The contract checks:

- Output 0 is the maker payment, at the right amount
- Output 1 is the relayer's claim (sellAmount BCH or sellAmount tokens)

Outputs 2, 3, 4… are free for the executor to use however it wants, as long as they
balance the tx (sum of input sats ≥ sum of output sats + tx fee, plus token conservation
per category).

So profit segregation costs:
- One extra output (~34 bytes for P2PKH)
- ~70 sats extra in tx fees at 2 sat/byte
- A tiny amount of dust pinning (the new UTXO must be ≥ 546 sats)

Trivially cheap relative to the bookkeeping clarity it provides.

---

## Sample tx structure (BCH→Token fill with profit segregation)

```
Inputs:
  [0] Covenant UTXO          → 30,602 sats, 0 tokens
  [1] Relayer token UTXO     → 5,000 sats, 1000 EGGS

Outputs:
  [0] Maker P2PKH            → 1,000 sats + 500 EGGS  (maker payment)
  [1] Relayer P2PKH          → 30,602 sats            (claim from covenant)
  [2] Relayer P2PKH (change) → 546+ sats + 500 EGGS   (token leftovers, operating)
  [3] Profit address P2PKH   → ~12,000 sats           (predicted profit slice)

  Fee = inputs − outputs ≈ 2,000 sats
```

Output [3] is what enables clean P&L: drain that address weekly, the operating wallet
stays funded at whatever level you targeted.

---

## Generating a profit address

For chipnet testing, any spare `bchtest:q…` cashaddr works. You can derive one with:

```bash
node -e '
  const m = require("mainnet-js");
  m.TestNetWallet.newRandom().then(w => console.log("WIF:", w.privateKeyWif, "addr:", w.cashaddr));
'
```

Set `RELAYER_PROFIT_ADDRESS=bchtest:q…` in the relayer's env before starting `npm start`.

For production, use a separate hardware-wallet-derived address that the relayer key
cannot spend — the profit slice is then secure even if the operating key is compromised.

---

## Verification in the E2E test

[`test/e2e_spread_capture.ts`](../../cashtoken-relayer/test/e2e_spread_capture.ts) does:

```ts
if (PROFIT_ADDR) {
  const profitUtxos = await provider.getUtxos(PROFIT_ADDR);
  const profitOutputs = profitUtxos.filter(u => u.txid === fillData.fillTxid);
  if (profitOutputs.length > 0) {
    const slice = profitOutputs.reduce((s, u) => s + BigInt(u.satoshis), 0n);
    pass(`profit slice ${slice} sats landed at profit address (tx=${fillData.fillTxid})`);
  } else {
    fail(`no profit-segregated output found at ${PROFIT_ADDR}`);
  }
}
```

— it confirms that the fill tx produced at least one UTXO at the profit address.
Set `RELAYER_PROFIT_ADDRESS` before running and this assertion exercises the full path.

---

## Failure modes & how to spot them

| Symptom | Cause | Fix |
|---|---|---|
| Server logs `Invalid profit address (...); segregation disabled` | Bad cashaddr format | Verify checksum, retype |
| Executor logs `BCH profit slice: 0 sats` | predicted profit was 0 or too small | Check policy or expect zero profit on borderline trades |
| Token change output gets bigger than expected, no profit output | Token leftovers consumed the operating change budget | Increase pre-fill dust allocation (currently 5000n in `executePrefill`) |
| Profit address balance grows but operating wallet drains | Profit slice too aggressive — over-allocating | Cap with: `predictedProfit = predictedProfit > change/2 ? change/2 : predictedProfit` |
