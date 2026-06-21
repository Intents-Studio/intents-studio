# Miden VM Integration — What to Expect Next

---

## Immediate (This Week)

### Step 1: Confirm Binary ✅ / 🔄
```bash
miden-vm --version
# Expected: miden-vm 0.x.x or similar
```
Build running as of May 12, 2026 from `next` branch on Windows.

### Step 2: First Real Proof
```bash
# Test with fibonacci example first (confirms toolchain works)
cd miden-vm/miden-vm/masm-examples/fib
miden-vm prove fib.masm
# Should produce fib.proof (~33KB)
ls -lh fib.proof

# Then test our circuit
cd bsc-bch-server
echo '{"operand_stack":["42"],"advice_stack":["42"]}' > test.inputs
miden-vm prove miden-programs/evm-verify.masm -i test.inputs -p test.proof
ls -lh test.proof
```

### Step 3: Full E2E with Real Proof
1. Set `MOCK_STARK_PROOFS=false` in `.env`
2. Start server: `npx tsx src/index.ts`
3. Run test: `npx tsx scripts/test_zk_stark_swap.ts`
4. Observe real ~33KB proof flowing through the state machine

**Expected result:** `COMPLETED` status, real proof hex in `intent.secret`, BCH claim still mocked.

---

## Stage 2: Real BCH On-Chain Verification (Weeks 2–4)

### What needs to be built

**1. Deploy `StarkVerifier.cash` to Chipnet**

Starting point: DevRel's working `OP_BEGIN`/`OP_UNTIL` Merkle verifier from `21-devrel-chat-merkle-zkp.md`.

The contract takes the 33KB Miden proof as an unlocking argument, loops through the FRI Merkle paths using `OP_BEGIN`/`OP_UNTIL`, and verifies the polynomial commitment.

Resources:
- DevRel template: `21-devrel-chat-merkle-zkp.md`
- Bitauth IDE: `ide.bitauth.com/import-gist/60e779f718515b83fb80706e078acdb3`
- Chipnet Chaingraph: `chipnet.chaingraph.cash`

**2. Wire up `BCHService.claimStarkCovenant()`**

Replace the mock return with real CashScript instantiation:
```typescript
// src/services/BCHService.ts
async claimStarkCovenant(contractAddress: string, starkProof: string): Promise<string> {
    const artifact = JSON.parse(fs.readFileSync('./src/artifacts/StarkVerifier.json', 'utf8'));
    const contract = new Contract(artifact, [FRI_ROOT], { provider: this.provider });
    const tx = await contract.functions
        .verify(hexToBin(starkProof))
        .to(this.solverAddress, DUST_LIMIT)
        .send();
    return tx.txid;
}
```

**3. Update `evm-verify.masm` to prove real EVM data**

Stage 2 circuit (more complex):
```masm
# Proves: EVM receipt with txHash is included in block with blockHash
# Uses: Keccak256 inside Miden (via standard library or custom implementation)
# Public:  [txHash_felt, blockHash_felt]
# Secret:  [receipt_rlp_bytes, merkle_path_nodes...]

begin
    # 1. Load Merkle path from advice
    # 2. Compute receipt trie root from path + receipt
    # 3. Assert root matches blockHash commitment
    # 4. Assert receipt contains expected transfer to user's address
end
```

---

## Stage 3: Triton VM (Production, Post-Quantum)

### When to switch
- BCH mainnet upgrade (May 15, 2026) confirms stable `OP_BEGIN` + BigInt toolchain
- CashScript SDK gets native support for 2026 opcodes
- Triton v3.0.0 CLI confirmed working on target deployment environment

### What changes
- `feat/triton-stark` branch
- `triton-programs/evm-verify.tasm` — real Triton Assembly circuit
- `StarkProverService.ts` — swap `miden-vm prove` → `triton prove`
- BCH covenant — adjust for Triton proof format (~90KB FRI structure)
- Proof size: ~90KB (still fits in 100KB BCH limit, tighter but viable)

### Why the switch is worth it
| Property | Miden | Triton |
|---|---|---|
| Trusted setup | None | None |
| Post-quantum | Partial | Yes (hash-based only) |
| Privacy model | Weaker | Full |
| BCH community alignment | Good | Perfect |
| TxV5 + aggregation | Works | Works |

---

## Stage 4: TxV5 + CashToken Aggregation (Future)

Once TxV5 activates (proposed CHIP):
- Solver submits ONE 33KB proof as a **read-only input**
- **400+ Intent UTXOs** verify against that single proof simultaneously
- Zero byte overhead per-intent beyond the UTXO itself
- Combined with CashToken Cross-Address Aggregation (Quantumroot pattern):
  → Single solver transaction sweeps 400+ intents with one proof

This is the endgame for solver profitability at scale.

---

## Risks and Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Miden proof format incompatible with BCH script | Medium | Use Bitauth IDE to prototype verifier before full implementation |
| `OP_BEGIN` loops hit BCH VM cost limits | Low | BigInt + VM limit upgrade (May 2025) removed rigid limits |
| Miden `next` branch API changes | Low | Pin to a specific commit hash after confirmed working |
| Proof generation too slow for solver economics | Low | Miden: 2–10s. With parallelism, solver can prove multiple intents concurrently |
| EVM receipt proof circuit complexity | High | Start with hash-preimage PoC, add full Merkle proof incrementally |

---

## Success Criteria

| Milestone | Done? |
|---|---|
| `miden-vm` binary installed and working | ✅ v0.24.0 in WSL (May 12, 2026) |
| First real proof generated from `evm-verify.masm` | ✅ 35KB in 47ms |
| E2E test passes with `MOCK_STARK_PROOFS=false` | ✅ COMPLETED status, real 35,819B proof (May 12, 2026) |
| `StarkVerifier.cash` deployed on Chipnet | ⏳ |
| BCH covenant actually verifies Miden proof on-chain | ⏳ |
| Full trustless E2E: EVM fill → Miden proof → BCH claim | ⏳ |
| Demo ready for BCH community / Bliss 2026 | ⏳ |
