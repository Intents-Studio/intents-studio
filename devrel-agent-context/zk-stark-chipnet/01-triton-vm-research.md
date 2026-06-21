# Triton VM Research & Integration Guide

**Status:** Research & Evaluation  
**Target Architecture:** BCH Chipnet (May 2026 upgrade primitives)

## What is Triton VM?

Triton VM is a STARK-based (Scalable Transparent ARguments of Knowledge) virtual machine. It allows you to prove that some computation was executed correctly, without revealing the inputs to that computation (if you choose to keep them private) and without the verifier needing to re-run the entire computation.

*   **GitHub:** [TritonVM/triton-vm](https://github.com/TritonVM/triton-vm)
*   **Documentation:** [triton-vm.org/spec](https://triton-vm.org/spec/)

### Why Triton for BCH Intents?

Our DevRel partner ("Adaptive Blocksize Limit") explicitly highlighted Triton VM as the superior choice for our architecture over alternatives like Polygon Miden.

**The Key Reasons:**
1.  **No Trusted Setup:** Triton uses pure STARKs (relying only on hash functions), meaning no toxic waste or trusted ceremonies are required.
2.  **Post-Quantum Security:** Hash-based cryptography (like the ML-KEM768 already tested on chipnet) provides resistance against quantum computers.
3.  **Recursive Verification:** Triton is specifically designed to efficiently verify STARK proofs *within* other STARK proofs.
4.  **BCH Ethos Alignment:** Pure transparency and trustlessness align perfectly with Bitcoin Cash's architectural philosophy.

While Triton proofs are larger (~90-96KB) than SNARKs, BCH's large block sizes and the upcoming `TxV5` (Read-Only Inputs) make this size irrelevant for our use case.

## Tooling & Ecosystem

### 1. Triton CLI
The command-line interface is the primary way we will interact with Triton VM during testing.

*   **Repo:** [TritonVM/triton-cli](https://github.com/TritonVM/triton-cli)
*   **Capabilities:**
    *   `run`: Execute a Triton assembly program.
    *   `prove`: Generate a STARK proof of correct execution.
    *   `verify`: Verify a given STARK proof.
    *   `profile`: Analyze the performance of proof generation/verification.

### 2. Triton TUI
A Text User Interface for writing and debugging Triton assembly programs interactively. Useful for the initial learning curve.

*   **Repo:** [TritonVM/triton-tui](https://github.com/TritonVM/triton-tui)

## Implementation Strategy on Chipnet

To build trustless cross-chain settlement, we need to move from off-chain optimistic relayers to on-chain mathematical verification.

### Step 1: The Solana Side (Prover)
When a solver executes an intent on Solana, they must generate a cryptographic proof that the transaction occurred exactly as specified by the user's intent.
*   We will use Triton VM (via the Rust library or CLI) on the solver's backend to execute a verification program.
*   This program takes the Solana transaction data and the user's intent as input, and outputs `true` if they match.
*   Triton VM generates a ~90KB STARK proof of this successful execution.

### Step 2: The BCH Side (Verifier)
This is the challenging part: writing a CashScript covenant that can verify the STARK proof.
*   **The May 2026 Advantage:** We must use the `OP_BEGIN` and `OP_UNTIL` opcodes (currently active on chipnet) to write the loops required for FRI (Fast Reed-Solomon Interactive Oracle Proofs of Proximity) polynomial evaluation, which is central to STARK verification.
*   **The Math:** We will utilize the native BigInt capabilities (introduced in 2025) to handle the finite field arithmetic required by the STARK proof.

## Action Plan for ZK Integration

1.  **Environment Setup:** Install `triton-cli` and `triton-tui` locally.
2.  **Hello World STARK:** Write a simple Triton assembly program (e.g., verifying a hash preimage), generate a proof, and verify it using the CLI.
3.  **Analyze Proof Structure:** Understand the byte layout of a Triton STARK proof to prepare for parsing it within a CashScript contract.
4.  **Prototype Verifier (Jump!):** Use the `jump.layer1.cash` tool to transpile an existing Solidity STARK verifier (if available) or basic cryptographic primitives into CashScript to jumpstart our development.
5.  **Chipnet Deployment:** Deploy a basic proof verification covenant to the BCH chipnet and test it using Bitauth IDE.
