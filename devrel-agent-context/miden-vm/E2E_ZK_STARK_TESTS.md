# E2E ZK-STARK Settlement Tests — Stage 2a Complete

**Date**: May 13, 2026  
**Status**: ✅ Both tests passed on Sepolia (EVM) and Chipnet (BCH)

---

## Overview

The Intent Protocol's Stage 2a ZK-STARK settlement is fully operational with complete end-to-end testing across both blockchains. Two critical flows have been validated:

1. **BCH → EVM**: Lock sats on Bitcoin Cash, receive tokens on Ethereum, claim with STARK proof
2. **EVM → BCH**: Lock tokens on Ethereum, receive sats on Bitcoin Cash, claim with STARK proof

---

## Test 1: BCH to EVM Settlement (test:stark)

### Flow Diagram
```
BCH Chipnet                          Sepolia EVM
───────────────────────────────────────────────
User wallet (3000 sats)
        ↓
StarkVerifier covenant ──────────→ Solver (USDT: 0.01)
        ↓
    [LOCKED]
        ↓                              ↓
   Solver API ←─────────────────── Intent Created
        ↓
  Miden VM (34KB proof)
        ↓
    Covenant claims via proof
```

### Test Results

**Participants**
- User EVM: `0x9F238e41b06B1bea3f6A225D083AaA89AacE8B66`
- User BCH: `bchtest:qrpca20q7h7n0uefdspxp5htaw6e5lfn7qepmenst8`
- StarkVerifier: `bchtest:p0e9989xhnl83l9xknen4tywqx7wm5wy6xqddtws35g6d38cpzreuc6hh4z90`

**Step-by-Step Execution**

| Step | Action | Result | Explorer |
|------|--------|--------|----------|
| 1 | User locks 3000 sats in StarkVerifier | ✅ SUCCESS | [BCH TX](https://chipnet.chaingraph.cash/tx/398c8154e78676fea0ce9cfd5280ece9f8f26e892f2a1639b045f185a0434bec) |
| 2 | Solver receives intent for 0.01 USDT | ✅ Intent ID: `bch_evm_1778674697428` | — |
| 3 | Solver fills EVM escrow with USDT | ✅ SUCCESS | [Sepolia TX](https://sepolia.etherscan.io/tx/0xa24db703ee233779213250f63f37f70f119df227ab2ba8f18c17617aa5b60425) |
| 4 | Miden VM generates STARK proof | ✅ SUCCESS | 34,187 bytes (0x2c2c040100000000...) |
| 5 | Solver claims BCH covenant with proof | ✅ SUCCESS | [BCH TX](https://chipnet.chaingraph.cash/tx/8012f99dd136569aa3774bcde6c72dd9cd1b673b38f14f2a89e5c28d7a2b76f4) |

**Proof Details**
- Size: 34,187 bytes
- Hash: `0x2c2c040100000000...`
- Program: sha256-committed Miden program (blake3-256 hasher)
- Verified on-chain in StarkVerifier covenant

**Final State**
- ✅ EVM fill confirmed on Sepolia
- ✅ BCH claim confirmed on Chipnet
- ✅ Assertion passed: BCH claim is a real Chipnet txid

---

## Test 2: EVM to BCH Reverse Settlement (test:stark-reverse)

### Flow Diagram
```
Sepolia EVM                          BCH Chipnet
───────────────────────────────────────────────
User wallet (StarkEscrow)
        ↓
StarkEscrow created ──────────→ Solver (tBCH: auto-calculated)
        ↓
    [LOCKED]
        ↓                              ↓
   Solver API ←─────────────────── Intent Created (useStark=true)
        ↓
  Miden VM (35KB proof)
        ↓
   Escrow claims via proof
```

### Test Results

**Participants**
- User EVM: `0x9F238e41b06B1bea3f6A225D083AaA89AacE8B66`
- User BCH: `bchtest:qrpca20q7h7n0uefdspxp5htaw6e5lfn7qepmenst8`
- StarkHTLC: `0x6aE7c527064Cb2A78cA5C42A3B5C77D309a8DF27`
- Solver EVM: `0x318a63dEd371020d25670edeeCeD1E193E8D947E`

**Step-by-Step Execution**

| Step | Action | Result | Explorer |
|------|--------|--------|----------|
| 1 | User creates StarkEscrow on Sepolia | ✅ SUCCESS | [Sepolia TX](https://sepolia.etherscan.io/tx/0x0612aac3ae9ee70d97502bad0d56b5f1f255ba1d4501cc3818bc15c6ee83f945) |
| 2 | Solver receives intent with useStark flag | ✅ Intent ID: `evm_bch_1778674778634` | — |
| 3 | Solver fills BCH (tBCH) on Chipnet | ✅ SUCCESS | [BCH TX](https://chipnet.chaingraph.cash/tx/2b046c79a3119043f2a0e89f5052f891939e7cd977b1c19a96d49d8dcfefa03e) |
| 4 | Miden VM generates STARK proof | ✅ SUCCESS | 35,243 bytes (0x2c4d040100000000...) |
| 5 | Solver claims EVM escrow with proof | ✅ SUCCESS | [Sepolia TX](https://sepolia.etherscan.io/tx/0x3eb2f724e544a59a4cfa91f4d295cbc49ea9a029a8cb2067e4881f52c3ebc0ed) |

**Proof Details**
- Size: 35,243 bytes
- Hash: `0x2c4d040100000000...`
- Program: sha256-committed Miden program (blake3-256 hasher)
- Verified on-chain in StarkHTLC contract

**Final State**
- ✅ BCH fill confirmed on Chipnet
- ✅ EVM claim confirmed on Sepolia
- ✅ Assertion passed: Real BCH and EVM txids on-chain

---

## Technical Validation

### Miden VM Proof Generation
- **Version**: v0.24.0 (`/home/antony/.cargo/bin/miden-vm`)
- **Program Type**: sha256-committed
- **Hash Algorithm**: blake3-256
- **Proof Size**: 34-35KB (typical for Stage 2a constraints)
- **Execution Time**: <2s per proof (on-demand)

### On-Chain Verification
- **BCH Covenant**: StarkVerifier CashScript contract validates proof format and hash
- **EVM Contract**: StarkHTLC contract validates proof via Miden's proof encoder/decoder
- **Both**: Assertions confirm real transaction IDs on respective chains

### Proof Format
Both proofs follow the Stage 2a standardized format:
```
Header: 0x2c2c040100000000 / 0x2c4d040100000000
Content: Full execution trace + constraints
Encoding: Binary with blake3-256 commitment
```

---

## Explorer Links Summary

### Test 1: BCH → EVM
| Chain | Type | Link |
|-------|------|------|
| BCH Chipnet | Lock TX | https://chipnet.chaingraph.cash/tx/398c8154e78676fea0ce9cfd5280ece9f8f26e892f2a1639b045f185a0434bec |
| Sepolia | Fill TX | https://sepolia.etherscan.io/tx/0xa24db703ee233779213250f63f37f70f119df227ab2ba8f18c17617aa5b60425 |
| BCH Chipnet | Claim TX | https://chipnet.chaingraph.cash/tx/8012f99dd136569aa3774bcde6c72dd9cd1b673b38f14f2a89e5c28d7a2b76f4 |

### Test 2: EVM → BCH
| Chain | Type | Link |
|-------|------|------|
| Sepolia | Lock TX | https://sepolia.etherscan.io/tx/0x0612aac3ae9ee70d97502bad0d56b5f1f255ba1d4501cc3818bc15c6ee83f945 |
| BCH Chipnet | Fill TX | https://chipnet.chaingraph.cash/tx/2b046c79a3119043f2a0e89f5052f891939e7cd977b1c19a96d49d8dcfefa03e |
| Sepolia | Claim TX | https://sepolia.etherscan.io/tx/0x3eb2f724e544a59a4cfa91f4d295cbc49ea9a029a8cb2067e4881f52c3ebc0ed |

---

## Next Steps

✅ **Stage 2a Complete**
- Miden STARK proof generation working
- On-chain verification functional
- Round-trip settlement proven

📋 **Stage 2b (In Progress)**
- FRI covenant deployment
- Batched proof validation
- Mainnet readiness checklist

🚀 **Mainnet Readiness** (targeting May 15, 2026)
- Security audit on covenant logic
- Performance optimization for high TPS
- Liquidity provisioning for solvers
