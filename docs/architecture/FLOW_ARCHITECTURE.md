# Intents Protocol Agent - Architecture & Execution Flow

This document details the precise architecture of the Intents Protocol Agent, explaining how the QVAC local AI, the MCP Server, and the WDK Wallet interact to create a completely trustless, decentralized intent execution layer.

## High-Level Architecture Diagram

```mermaid
graph TD
    A[User Prompt: "Swap 50 USDT to BCH"] -->|Text| B(Agent Client / Chat UI)
    B -->|IPC Request| C{QVAC Local AI Engine}
    
    C -->|Reads Context| D[devrel-agent-context]
    C -->|Tool Call: prepare_swap| E[Intents MCP Server]
    
    E -->|Queries Routes| F[cashtoken-relayer / bsc-bch-server]
    F -->|Returns Route & Payload| E
    
    E -->|Status: PAUSED_FOR_SIGNATURE| B
    B -->|Triggers UI Prompt| G[WDK Wallet Context]
    
    G -->|User Clicks Sign| H((Signature Generated))
    H -->|Resume Tool Execution| E
    
    E -->|Broadcast Tx| F
    F -->|TxID| E
    E -->|Status: COMPLETED| B
    B -->|Renders Success| A
```

## The 3 Core Pillars

### 1. The QVAC Agent Client (Frontend & IPC)
Built on Electron and React, this is the interface the user sees. It mimics enterprise coding agents (like Claude Desktop).
- **No Bulky Web Widgets**: Instead of standard React buttons, it renders "Claude-style Tool Execution Blocks" showing exactly what the AI is thinking (Chain of Thought) and doing.
- **IPC Bridge**: Passes user intents securely to the Node.js backend to bypass browser limits.

### 2. The Model Context Protocol (MCP) Server
Instead of hardcoding swap logic into the AI prompt, we extracted the entire protocol into a standardized MCP Server.
- Allows **any** agent (Claude, Cursor, etc.) to securely call our swap infrastructure.
- Exposes tools: `get_supported_tokens()`, `prepare_swap()`, `execute_intent()`.

### 3. The WDK Wallet Layer
The final barrier of trust. Even if the AI hallucinates, it cannot spend funds.
- When the MCP Server executes a swap, it pauses and yields control back to the UI.
- The UI leverages the `useActiveSigner` hook from the WDK Wallet Provider to prompt the user.
- The transaction only executes once the user cryptographically signs the MCP payload.

## Pre-Paid Auto-Swap Payment Routing (Phase 5)
When a user delegates inference to the **QVAC Shared Network** (instead of running the model locally), they must pay for compute.
- The UI intercepts the prompt and forces an immediate MCP tool call for `prepare_swap` (flagged as `isComputePayment: true`).
- The user is prompted to sign a transaction to pay exactly `1 USDT`.
- **Auto-Routing**: The user does not need to hold USDT. The architecture triggers an implicit Intent Swap (e.g., SOL -> USDT) via the MCP Server, and uses the resulting USDT to pre-pay the peer network.
- The AI inference is strictly gated; the prompt is only processed *after* the WDK wallet confirms the compute payment.
