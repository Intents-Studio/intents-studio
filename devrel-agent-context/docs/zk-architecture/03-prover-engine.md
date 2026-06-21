# The Prover Engine (Triton VM)

The solver node is no longer just a transaction relayer; it is a heavy cryptographic **Prover**. 

We utilize **Triton VM**—a purely transparent, post-quantum secure STARK engine written in Rust—to generate cryptographic proof that the EVM transaction occurred exactly as the intent specified.

## Prover Execution Architecture

```mermaid
flowchart TD
    A[Relayer Core] -->|txHash + Intent Details| B(StarkProverService.ts)
    B --> C{MOCK_STARK_PROOFS?}
    C -->|True| D[Return 1KB Mock Hex]
    
    C -->|False| E[Triton CLI Execution]
    E --> F[Read evm-verify.tasm]
    E --> G[Inject txHash as Public Input]
    F & G --> H((Triton VM Prover))
    
    H -->|~2-10 Minutes Compute| I[Generate 90KB STARK Proof]
    I --> J[Return Proof to Relayer]
```

## Setup & Configuration

### Prerequisites
To run the full prover (non-mocked), solvers must have the Rust toolchain and Triton CLI installed locally.

```bash
curl --proto '=https' --tlsv1.2 -sSf https://sh.rustup.rs | sh
cargo install triton-cli
```

### The `MOCK_STARK_PROOFS` Flag
> [!TIP]
> Real STARK proof generation via Triton VM takes several minutes depending on the hardware. 
> For E2E functional testing, set `MOCK_STARK_PROOFS=true` in your `.env`. This allows the relayer to instantly transition through the `GENERATING_PROOF` state and proceed to the BCH settlement phase using a placeholder hex string.

### The Triton Assembly Program
The logic that proves the EVM state resides in `triton-programs/evm-verify.tasm`. This program defines the arithmetic rules for verifying the Merkle Patricia Trie path of the EVM transaction receipt against the block hash.
