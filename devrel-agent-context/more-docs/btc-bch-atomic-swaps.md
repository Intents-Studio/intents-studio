# BTC ↔ BCH Atomic Swaps — Architecture & Implementation

> **TL;DR:** BTC-BCH is the easiest atomic swap to implement because both chains share the same scripting language, the same curve (secp256k1), and native HTLC support. Your existing `CrossChainHTLC.cash` contract works almost identically on BTC.

---

## Why BTC-BCH Is the Simplest Swap

Unlike BCH ↔ Solana (different VM, different curve) or BCH ↔ XMR (different curve entirely), BTC and BCH are **siblings**:

| Property | BCH | BTC |
|---|---|---|
| Script language | Bitcoin Script | Bitcoin Script |
| Curve | secp256k1 | secp256k1 |
| Hash functions | SHA-256, HASH160 | SHA-256, HASH160 |
| Timelock opcodes | `OP_CHECKLOCKTIMEVERIFY` | `OP_CHECKLOCKTIMEVERIFY` |
| HTLC support | ✅ Native | ✅ Native |
| Address format | CashAddr (`bitcoincash:q...`) | Bech32 (`bc1...`) or Legacy (`1...`) |
| Script wrapping | P2SH32 | P2SH / P2WSH (SegWit) |
| Avg block time | ~10 min | ~10 min |
| Avg fee | ~1 sat/byte (~$0.001) | ~10-50 sat/vbyte (~$1-10) |

**Both chains understand the same HTLC script.** The only differences are address encoding and transaction format (BTC uses SegWit witness data, BCH uses legacy-style signatures).

---

## How It Works

### The Standard HTLC Atomic Swap

```
ALICE has BCH, wants BTC
BOB has BTC, wants BCH

1. ALICE generates secret S, computes H = SHA256(S)

2. ALICE locks BCH in HTLC on BCH chain:
   ┌─────────────────────────────────────────┐
   │  IF                                      │
   │    SHA256(preimage) == H                  │
   │    AND Bob's signature                    │
   │  ELSE                                     │
   │    AFTER timelock_1 (e.g. 24 hours)       │
   │    Alice's signature (refund)             │
   │  ENDIF                                    │
   └─────────────────────────────────────────┘

3. BOB sees H on-chain, locks BTC in HTLC on BTC chain:
   ┌─────────────────────────────────────────┐
   │  IF                                      │
   │    SHA256(preimage) == H  (same hash!)    │
   │    AND Alice's signature                  │
   │  ELSE                                     │
   │    AFTER timelock_2 (e.g. 12 hours)       │
   │    Bob's signature (refund)               │
   │  ENDIF                                    │
   └─────────────────────────────────────────┘

4. ALICE claims BTC by revealing S on the BTC chain

5. BOB sees S on BTC chain, uses it to claim BCH on the BCH chain

6. SWAP COMPLETE — trustlessly, atomically
```

### Timelock Strategy

The timelocks must be **staggered** to prevent race conditions:

| Lock | Chain | Timelock | Why |
|---|---|---|---|
| HTLC 1 (first lock) | BCH | **24 hours** | Alice locks first, needs longest timelock for safety |
| HTLC 2 (second lock) | BTC | **12 hours** | Bob locks second, shorter timelock so Alice claims first |

**Rule:** The first locker's timelock must be **at least 2x** the second locker's timelock. This ensures Alice can claim BTC and Bob still has time to extract the secret and claim BCH before Alice's refund window opens.

---

## BCH-Side HTLC Script (CashScript)

Your existing `CrossChainHTLC.cash` already works for this:

```cashscript
contract CrossChainHTLC(
    bytes20 senderPkh,      // Alice (locks BCH)
    bytes20 recipientPkh,   // Bob (claims with secret)
    bytes32 secretHash,     // H = SHA256(S)
    int timelock            // 24-hour expiry
) {
    function claim(pubkey recipientPk, sig recipientSig, bytes32 secret) {
        require(hash160(recipientPk) == recipientPkh);
        require(checkSig(recipientSig, recipientPk));
        require(sha256(secret) == secretHash);
    }

    function refund(pubkey senderPk, sig senderSig) {
        require(hash160(senderPk) == senderPkh);
        require(checkSig(senderSig, senderPk));
        require(tx.time >= timelock);
    }
}
```

**No changes needed.** This is identical to what you use for BCH ↔ Solana HTLCs.

---

## BTC-Side HTLC Script (Raw Bitcoin Script)

The BTC side needs a standard HTLC in Bitcoin Script. This uses P2WSH (SegWit) for lower fees:

```
OP_IF
    OP_SHA256 <secret_hash> OP_EQUALVERIFY
    <alice_pubkey> OP_CHECKSIG
OP_ELSE
    <timelock> OP_CHECKLOCKTIMEVERIFY OP_DROP
    <bob_pubkey> OP_CHECKSIG
OP_ENDIF
```

### BTC HTLC Claim Transaction (Alice claiming BTC)
```
Witness: <alice_sig> <secret> <01>   (01 = take IF branch)
```

### BTC HTLC Refund Transaction (Bob refunding after timeout)
```
Witness: <bob_sig> <00>              (00 = take ELSE branch)
nLockTime: <timelock>
```

---

## Integration with BCH Intents Solver Network

Here's where your solver model makes BTC-BCH swaps vastly superior to 00 Protocol's basic P2P matching:

### Without Solver (00 Protocol's approach)
```
Alice posts: "I want to swap 1 BCH for 0.01 BTC"
              ↓
     Waits for someone to match...
              ↓
     Maybe someone shows up, maybe not
              ↓
     Manual P2P coordination via Nostr
```

### With BCH Intents Solver Network
```
Alice signs intent: "I want ≥ 0.01 BTC for my 1 BCH"
              ↓
     Dutch Auction starts (price decays)
              ↓
     Solvers compete to fill at best price
              ↓
     Winning solver:
       1. Creates BCH HTLC (Alice's BCH locked)
       2. Creates BTC HTLC (Solver's BTC locked)
       3. Alice claims BTC, reveals secret
       4. Solver claims BCH with secret
              ↓
     Done — fast, competitive, best price
```

### How the Solver Fills a BTC-BCH Swap

```
┌──────────┐     ① Sign Intent      ┌───────────────────┐
│  User     │ ──────────────────→    │  Intent Registry   │
│ (has BCH) │                        │  (Movement Hub)    │
└──────────┘                        └────────┬──────────┘
                                             │
                                    ② Solver sees intent
                                             │
                                    ┌────────▼──────────┐
                                    │  Solver             │
                                    │  (has BTC + BCH)    │
                                    └────────┬──────────┘
                                             │
                            ③ Create HTLCs on both chains
                                             │
                         ┌───────────────────┼──────────────┐
                         │                                   │
                  ┌──────▼──────┐                    ┌──────▼──────┐
                  │  BCH HTLC    │                    │  BTC HTLC    │
                  │  (user's BCH │                    │  (solver's   │
                  │   locked)    │                    │   BTC locked) │
                  └─────────────┘                    └──────────────┘
                         │                                   │
                         │    ④ User claims BTC (reveals S)  │
                         │                                   │
                         │    ⑤ Solver claims BCH (uses S)   │
                         │                                   │
                    SWAP COMPLETE
```

---

## What You Need to Build

### 1. BTC Wallet/Transaction Module (new)

You need basic BTC transaction capabilities:

| Feature | Purpose | Library |
|---|---|---|
| BTC address derivation | Generate solver's BTC addresses | `@noble/secp256k1` + BIP32 |
| BTC HTLC script construction | Build the P2WSH HTLC script | `bitcoinjs-lib` or manual script |
| BTC transaction signing | Sign claim/refund transactions | `bitcoinjs-lib` |
| BTC UTXO management | Track solver's BTC UTXOs | Blockstream/Mempool API |
| BTC fee estimation | Estimate appropriate sat/vbyte | Mempool.space API |

**Recommended library:** [`bitcoinjs-lib`](https://github.com/bitcoinjs/bitcoinjs-lib) — the standard BTC library for JS/TS, widely used and audited.

### 2. BTC Relayer Module (new)

A relayer module that monitors BTC for HTLC events:

```
btc-relayer/
├── src/
│   ├── BtcHtlcBuilder.ts     # Construct BTC HTLC P2WSH scripts
│   ├── BtcTransactionBuilder.ts  # Build + sign BTC claim/refund TXs
│   ├── BtcChainMonitor.ts     # Watch BTC chain for HTLC events
│   ├── BtcWalletService.ts    # Solver's BTC wallet (keys, UTXOs)
│   └── BtcBchRelayerCore.ts   # Orchestrator: coordinate both chains
```

### 3. SDK Package: `sdk-btc-swap` (new)

```
packages/sdk-btc-swap/
├── src/
│   ├── BtcHtlc.ts            # BTC HTLC script builder
│   ├── BtcBchSwapOrchestrator.ts  # Full swap lifecycle
│   └── index.ts
```

### 4. Existing Components That Work As-Is

| Component | BTC-BCH Ready? | Notes |
|---|---|---|
| `CrossChainHTLC.cash` | ✅ Yes | BCH side — no changes |
| `CrossChainHTLCContract.ts` | ✅ Yes | SDK wrapper — no changes |
| `sdk-common` (errors, types) | ✅ Yes | Shared utilities |
| `sdk-wallet-adapter` | ⚠️ Add BTC | Need BTC wallet adapter |
| Intent Registry (Movement) | ✅ Yes | Just register BTC as a new chain |
| Frontend swap UI | ⚠️ Add BTC | Add BTC as chain option |

---

## BTC-Specific Considerations

### Fee Management
BTC fees are **significantly higher** than BCH fees. The solver needs to account for:
- **HTLC lock TX**: ~150 vbytes → ~$1-5 at typical fee rates
- **HTLC claim TX**: ~200 vbytes → ~$2-7
- **Total round-trip**: ~$3-12 in BTC fees per swap

This means BTC-BCH swaps have a **minimum viable swap size** below which fees eat the spread. Solvers need to factor BTC fees into their profitability calculation.

### Confirmation Times
Both chains target ~10 min blocks, but BTC is more congested:
- **BCH**: 1 confirmation is usually sufficient (~10 min)
- **BTC**: 1 confirmation recommended, but mempool can delay (~10 min to hours)

The solver should wait for at least 1 BTC confirmation before claiming on the BCH side.

### SegWit vs Legacy
Use **P2WSH (SegWit)** for BTC HTLCs:
- Lower fees (witness discount)
- Standard practice for modern BTC scripts
- `bitcoinjs-lib` has full P2WSH support

### RBF (Replace-By-Fee)
BTC supports RBF, meaning a pending transaction can be replaced with a higher-fee version. The solver should:
- Monitor for RBF replacements on HTLC lock transactions
- Only proceed once the HTLC is confirmed (not just in mempool)

---

## Privacy: Optional Stealth Mode

As discussed with DevRel, stealth addresses can be applied here too:

| Without Stealth | With Stealth |
|---|---|
| BCH HTLC pays to Bob's known address | BCH HTLC pays to Bob's stealth address |
| BTC HTLC pays to Alice's known address | BTC HTLC pays to Alice's stealth address (if BTC supports it) |
| On-chain: both sides linkable | On-chain: addresses are one-time, unlinkable |

**Note:** BTC stealth addresses are less mature than BCH's, but the same ECDH math works on both chains since they share secp256k1.

---

## Comparison: BCH Intents vs 00 Protocol for BTC-BCH Swaps

| | **BCH Intents** | **00 Protocol** |
|---|---|---|
| Matching | Solver competition + Dutch Auction | Manual P2P via Nostr |
| Execution speed | Automatic (solver fills instantly) | Manual (wait for counterparty) |
| Price discovery | Dutch Auction decay → best price | None (fixed ask price) |
| Liquidity | JIT from solvers (deep) | P2P (whoever's online) |
| Privacy option | Stealth addresses (optional) | Stealth addresses (built-in) |
| Script approach | HTLC (SHA-256 hash) | Adaptor signatures (no hash on-chain) |
| Infrastructure | Relayer + solver network | Zero backend (Nostr only) |

---

## Implementation Priority

| Phase | What | Effort |
|---|---|---|
| **Phase 1** | `BtcHtlc.ts` — BTC HTLC script builder using `bitcoinjs-lib` | ~200 lines |
| **Phase 2** | `BtcWalletService.ts` — BTC key derivation + UTXO tracking | ~300 lines |
| **Phase 3** | `BtcBchSwapOrchestrator.ts` — Full swap lifecycle | ~400 lines |
| **Phase 4** | `BtcChainMonitor.ts` — Watch BTC chain for HTLC events | ~200 lines |
| **Phase 5** | Relayer integration + frontend BTC chain option | ~300 lines |
| **Total** | | **~1,400 lines** |

The BCH side requires **zero new code** — your existing `CrossChainHTLC.cash` and SDK wrappers work as-is. All the work is on the BTC side.
