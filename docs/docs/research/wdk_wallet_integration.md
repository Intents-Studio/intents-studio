# WDK Wallet & Transaction Integration Research

## Overview
The local AI intent bot must facilitate actual blockchain transactions, such as swaps, approvals, and signatures. We will leverage the Tether WDK (Wallet Development Kit) to manage Bitcoin and USDt transactions seamlessly.

## Key Features Required
- **Wallet Connection**: Connecting a user's wallet via WDK.
- **USDT for AI Infra**: Utilizing USDT to pay for shared AI infrastructure or relay networks when local hardware is insufficient (QVAC's Delegated Inference or Blind Relays).
- **Interactive Prompts**: When the local agent determines a user wants to swap or transfer, it shouldn't just generate text. It must generate an interactive transaction component.
- **Approvals & Signing**: The interactive components will directly interface with the WDK to request the user's signature.

## Workflow Example
1. User: "Swap 10 USDT for BCH"
2. Local AI (QVAC) parses intent and returns a structured intent object: `{ type: "SWAP", amount: 10, tokenIn: "USDT", tokenOut: "BCH" }`
3. UI renders a `SwapCard` component.
4. User clicks "Approve" -> Triggers WDK sign request.
5. User clicks "Execute" -> Broadcasts transaction via WDK.
