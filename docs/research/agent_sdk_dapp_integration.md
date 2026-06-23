# Agent SDK & DApp Integrations

## Executive Summary
This document covers the strategy for packaging the Intent Protocol Agent logic into a modular SDK (`@intent-protocol/agent-sdk`) and establishing broad compatibility via an OpenAI-compliant local server.

## 1. The `@intent-protocol/agent-sdk`
We are extracting our `qvac-client.ts` and `ChatFeed.tsx` logic into a publishable npm package.

### Target Audience
Web3 DApp developers looking to integrate AI Copilots, intent-based swap engines, or generative tools (like Text-to-Image) into their websites.

### Problem Solved
Currently, DApp developers must pay centralized providers (AWS, OpenAI, Midjourney) for backend API keys, forcing Web3 frontends to rely on Web2 subscription models.

### The Solution
By importing the `IntentCopilot` React component, developers embed a fully decentralized reasoning engine.
- **Auto-Routing:** The SDK handles checking the user's hardware. If capable, it runs the inference natively via `@qvac/sdk`. If not, it falls back to the P2P network.
- **Intent Transactions:** It seamlessly bridges with WalletConnect and the user's WDK to handle micro-payments to remote peers for compute.
- **Result:** $0 infrastructure cost for the DApp developer. Compute is crowd-sourced and directly monetized by the network nodes.

## 2. OpenAI-Compatible API Proxy (VS Code Integration)
To aggressively expand adoption of the local Intent Agent economy, we have implemented an OpenAI-compliant API Proxy within `src/server.ts`.

### How it Works
1. The Express proxy listens on `http://localhost:4000/v1/chat/completions`.
2. It perfectly mimics the OpenAI REST schema.
3. Users configure third-party software (VS Code Continue.dev, Cursor IDE, LangChain, AutoGPT) to override the OpenAI `baseURL` to `http://localhost:4000/v1`.
4. All third-party prompts are intercepted by our server and silently routed to the user's local QVAC engine or pushed to the Intent P2P Network.

### Impact
This allows the entire existing ecosystem of AI tools to natively use our decentralized economy with zero code changes. A developer can write code in VS Code using GitHub Copilot's interface, but the actual inference is served securely and privately by our network.
