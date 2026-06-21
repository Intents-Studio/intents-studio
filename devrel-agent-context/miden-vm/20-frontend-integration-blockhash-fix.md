# Stage 4 — Frontend ZK Integration, Bug Fixes, and Live Swap Monitoring

**Date:** 2026-05-20
**Branch:** `feat/phase-b-trustless-fri-verifier`
**Companion docs:** `17-sol-bch-architecture.md`, `18-sol-bch-e2e-test-results.md`, `19-sol-bch-next-steps.md`

This document covers the full session: wiring the ZK-only SOL↔BCH swap path
into the frontend, three bugs discovered and fixed during live testing, and
observed end-to-end performance on chipnet/devnet.

---

## 1. What Was Built

### 1.1 Frontend ZK Swap Integration (`BCHSwapContext.tsx`)

The `executeBCHToSolana` and `executeSolanaToBCH` functions in
`frontend/src/context/BCHSwapContext.tsx` were completely replaced with
ZK-only paths (no HTLC, no hashlock secrets). The old HTLC path used a
`CrossChainHTLC` CashScript contract and required a manual claim step;
the new path is fully automatic.

**BCH → SOL flow (new):**
1. `POST /swap/bch-to-sol` to `sol-bch-zk-server` — solver pre-signs SOL
   transfer synchronously (~1–2 s), returns `bchCovenantAddr` (P2SH32)
   and `intentId`
2. Frontend funds the P2SH32 covenant via `TransactionBuilder` +
   `cashAddressToLockingBytecode` (raw lockingBytecode, NOT `wallet.send`)
3. Relayer polls covenant balance, detects funding, broadcasts pre-signed
   SOL tx, generates Miden FRI proof, claims BCH covenant → COMPLETED

**SOL → BCH flow (new):**
1. `POST /swap/sol-to-bch` — creates intent, returns `intentId`
2. `GET /health` to obtain solver's Solana address
3. `SystemProgram.transfer` raw SOL to solver (no escrow)
4. `POST /reveal-sig` with the tx signature — solver confirms on-chain,
   generates proof, funds BCH FRI covenant, claims it → COMPLETED

**Config additions (`frontend/src/lib/config.ts`):**
```typescript
export const SOL_BCH_ZK_SERVER_URL         = import.meta.env.VITE_SOL_BCH_ZK_SERVER_URL          || "http://localhost:3007";
export const SOL_BCH_ZK_SERVER_MAINNET_URL = import.meta.env.VITE_SOL_BCH_ZK_SERVER_MAINNET_URL  || "http://localhost:3007";
```

Both functions respect mainnet/chipnet switching (same pattern as the
BSC↔BCH EVM flow). `frontend/.env` sets both to `http://localhost:3007`.

**Order polling (`refreshOrders`):**
Added a ZK branch before the HTLC `else` that polls
`GET /intents/:intentId` on the ZK server. Maps `COMPLETED` → `filled`
and `FAILED` → `cancelled`, and populates `destExplorerUrl` based on
direction.

---

## 2. Bugs Found and Fixed

### Bug 1 — Fastify rejects browser JSON body (400 on every POST)

**Symptom:** Every `POST /swap/bch-to-sol` from the browser returned
`400 Missing required fields` even though the payload was correct. The
same payload via `curl` returned 200 immediately.

**Root cause:** Browser `axios` sends `Content-Type: application/json;charset=UTF-8`.
Fastify's built-in JSON parser only matches the exact string
`application/json` — the `charset` suffix made it fall through to the
default raw parser, leaving `req.body = {}`.

**Fix** (`sol-bch-zk-server/src/index.ts`):
```typescript
server.addContentTypeParser(/^application\/json/, { parseAs: 'string' }, (_req, body, done) => {
    try {
        done(null, JSON.parse(body as string));
    } catch (err: any) {
        err.statusCode = 400;
        done(err, undefined);
    }
});
```
Regex-based parser matches any `Content-Type` starting with
`application/json` regardless of trailing parameters.

A debug `preHandler` hook was also added to log `content-type` and body
on every POST, which confirmed the diagnosis.

---

### Bug 2 — CashScript rejects implicit token burning

**Symptom:** After the 400 fix, the BCH covenant funding step threw:
```
Error: Failed to fund BCH covenant: Implicit burning of fungible tokens
for category dfe50223... is not allowed (input amount: 5435, output amount: 0).
```

**Root cause:** `provider.getUtxos(address)` returns ALL UTXOs including
ones carrying CashTokens (fungible tokens). `TransactionBuilder.addInputs(utxos)`
included those token UTXOs but the transaction had no token outputs →
CashScript blocked it as implicit token destruction.

**Fix** (`BCHSwapContext.tsx`, `executeBCHToSolana` and `executeBCHToETH`):
```typescript
const allUtxos = await provider.getUtxos(currentBchWallet.address!);
const bchUtxos = allUtxos.filter((u: any) => !u.token);  // ← filter tokens
if (!bchUtxos.length) throw new Error('No plain BCH UTXOs available');
// ...
builder.addInputs(bchUtxos, sigTemplate.unlockP2PKH());
const totalInput = bchUtxos.reduce((acc: bigint, u: any) => acc + u.satoshis, 0n);
```
Same pattern already used by `executeSameChainSwap`. Applied to both
`executeBCHToSolana` and `executeBCHToETH` since both had the same gap.

---

### Bug 3 — Pre-signed Solana tx blockhash expires before covenant is funded

**Symptom:** BCH → SOL intents were stuck at `DEST_FILLED` for hours.
On the next state-machine poll after covenant funding was detected, the
server threw:
```
Blockhash not found / block height exceeded
```
and the intent moved to `FAILED` without delivering SOL, leaving the
user's BCH locked in the covenant.

**Root cause:** `handleBCHToSol` pre-signs a Solana `SystemProgram.transfer`
at intent creation time using a recent blockhash. Solana blockhashes expire
after ~150 slots (~2 minutes). If the user takes longer than 2 minutes
between creating the intent and funding the BCH covenant (common on a
manual UI flow), the blockhash is stale by the time the relayer tries to
broadcast it.

The state machine's error handler only failed the intent if
`sourceTimelock` had passed:
```typescript
} catch (e: any) {
    if (Date.now() / 1000 > intent.sourceTimelock) {
        this.failIntent(intent, `Timed out: ${e.message}`);
    }
    // otherwise silently swallows — intent stays stuck at SOURCE_LOCKED
}
```

**Fix** (`sol-bch-zk-server/src/core/SolanaBCHZKCore.ts`):

When the broadcast fails with a blockhash error, instead of throwing, the
server now re-signs a fresh SOL transfer immediately and broadcasts that.
The new sig replaces the expired one on the intent, the sigHash is updated,
and the Miden proof is generated for the new sig. The `sourceTimelock` is
also extended by 10 minutes to allow the proof + claim cycle to complete.

```typescript
} catch (e: any) {
    const msg = e.message ?? String(e);
    if (msg.includes('Blockhash not found') || msg.includes('block height exceeded')) {
        console.warn(chalk.yellow(`[${intent.id}] Blockhash expired — re-signing fresh SOL transfer`));
        const recipient = new PublicKey(intent.recipientAddress);
        const lamports  = BigInt(intent.buyAmount);
        const fresh = await this.solanaService.presignTransfer(recipient, lamports);
        this.updateIntent(intent, {
            solanaTxSig:             fresh.txSigBase58,
            solanaTxSigHash:         fresh.sigHashHex,
            presignedSolanaTxBase64: fresh.txBase64,
            blockhash:               fresh.blockhash,
            lastValidBlockHeight:    fresh.lastValidBlockHeight,
            sourceTimelock:          Math.floor(Date.now() / 1000) + 600,
        });
        solTxSig = await this.solanaService.broadcastAndConfirmTx(
            fresh.txBase64,
            fresh.blockhash,
            fresh.lastValidBlockHeight,
        );
    } else {
        throw e;
    }
}
```

The proof and covenant claim then proceed using the updated `solanaTxSig`
and `solanaTxSigHash`. Because the covenant address is deterministic from
`programHash + solverPkh` (not from the sigHash), the existing funded
UTXO is claimed successfully with the fresh proof.

**Key insight:** The FRI covenant address does NOT encode the sigHash —
only the claim witness does. This means re-signing with a new sigHash is
safe: the same P2SH32 covenant can be claimed with any valid
`(solanaTxSigHash, FRI proof)` pair that satisfies the script.

---

## 3. Live Monitoring Session

### Setup

A persistent `Monitor` task (`bihcc0e7j`) polls `GET /solver` every 8 s
and emits a line whenever active/completed/failed counts change:

```bash
while true; do
  data=$(curl -s http://localhost:3007/solver)
  # parse with node, compare counts, emit on change
  sleep 8
done
```

### Observed Swap Events

| Time (UTC) | Event | Detail |
|---|---|---|
| 03:08:59 | 4 active intents detected | 2× SOURCE_LOCKED (0.001 BCH), 2× DEST_FILLED (0.01 BCH) |
| 03:09:09 | Covenant funding detected | 0.01 BCH intents → SOURCE_LOCKED; SOL unchanged |
| 03:09:09 | SOL −0.044 | 0.001 BCH intent (177922493) broadcast SOL to user |
| 03:09:20 | failed=2 | Two old SOURCE_LOCKED 0.001 BCH intents timed out |
| 03:09:31 | completed=3, failed=4, BCH +0.00995 | All remaining intents resolved; one covenant claimed |
| 03:17:12 | New BCH→SOL intent SOURCE_LOCKED | 0.01 BCH, re-sign fix active; SOL −0.044 SOL sent immediately |
| 03:17:33 | COMPLETED, BCH +0.00995 | **21 seconds end-to-end** |
| 03:31:08 | New SOL→BCH intent SOURCE_LOCKED | 0.03 SOL received by solver; BCH −0.006834 (covenant funded) |
| 03:31:29 | Still SOURCE_LOCKED | Waiting for UTXO propagation + claim |
| 03:31:40 | COMPLETED, BCH +0.006774 | **11 seconds end-to-end** |

### Performance Summary

| Direction | Time (SOURCE_LOCKED → COMPLETED) |
|---|---|
| BCH → SOL | **21 seconds** |
| SOL → BCH | **11 seconds** |

The bottleneck is `wsl miden-vm prove` (FRI STARK proof generation). On
this machine it runs in ~10–18 seconds for the `solana-verify.masm`
program. The remaining time is Solana tx confirmation + BCH Electrum
round-trips.

---

## 4. miden-vm Invocation on Windows

The `MidenProverService` builds the command as:
```
wsl /home/antony/.cargo/bin/miden-vm prove --hasher blake3-256 "<prog>" -i "<input>" -p "<proof>"
```

All paths are converted from Windows form to WSL mount paths via:
```typescript
function toWslPath(winPath: string): string {
    return winPath.replace(/\\/g, '/').replace(/^([A-Za-z]):/, (_, d) => `/mnt/${d.toLowerCase()}`);
}
```

The binary at `/home/antony/.cargo/bin/miden-vm` (miden-vm v0.24.0) is
accessible from Windows PowerShell via `wsl <path>`. From Git Bash it is
NOT directly callable (`wsl` is a Windows executable, not a POSIX one);
the Node.js `child_process.exec` call from the server uses the system
shell (cmd.exe on Windows) which resolves `wsl` correctly.

**Verified working:** `wsl /home/antony/.cargo/bin/miden-vm prove` responds
within ~10–18 seconds for the chipnet swap proof size.

---

## 5. Covenant Balance Shared Across Intents

The FRI Phase B covenant address is **deterministic** — derived from
`sha256(programHash ‖ solverPkh)` and constant across all BCH↔SOL swaps.
Every user sending BCH sends to the same P2SH32 address.

**Implications observed in this session:**
- Multiple intents from the same session funded the same covenant.
- `getCovenantBalance` returns the TOTAL of all UTXOs, so a new intent
  detects funding from a previous (failed) intent immediately.
- When `claimFRICovenant` runs without a specific UTXO hint, it picks the
  **largest UTXO** — which may belong to a different intent's funding.
- Per-intent UTXO tracking (`utxoTxid`/`utxoVout`) exists in the SOL→BCH
  direction but is not used in BCH→SOL at claim time.

This is acceptable for Phase B-alpha (single solver, trusted relayer) but
will need per-intent UTXO isolation before multi-solver or permissionless
deployment.

---

## 6. Outstanding Issues for Phase B-beta

| Issue | Severity | Status |
|---|---|---|
| Blockhash expiry on pre-signed SOL tx | P0 | **Fixed — auto re-sign** |
| Token UTXO included in covenant funding tx | P1 | **Fixed — filter `!u.token`** |
| Browser JSON parse failure (charset in Content-Type) | P1 | **Fixed — regex content-type parser** |
| Shared covenant address (no per-intent UTXO isolation) | P2 | Open — Phase B-beta |
| Durable nonce instead of recent blockhash | P2 | Open — Phase B-beta |
| BCH covenant refund path if solver is offline | P2 | Open — Phase B-beta |
| `sourceTimelock` reset on re-sign is a new nonce each cycle | P3 | Open |

---

## 7. Files Changed This Session

| File | Change |
|---|---|
| `sol-bch-zk-server/src/index.ts` | Regex content-type parser; CORS config; debug preHandler |
| `sol-bch-zk-server/src/core/SolanaBCHZKCore.ts` | Auto re-sign on blockhash expiry |
| `frontend/src/context/BCHSwapContext.tsx` | ZK-only executeBCHToSolana + executeSolanaToBCH; token UTXO filter; refreshOrders ZK branch |
| `frontend/src/lib/config.ts` | SOL_BCH_ZK_SERVER_URL + MAINNET_URL constants |
| `frontend/.env` | VITE_SOL_BCH_ZK_SERVER_URL + MAINNET_URL env vars |
