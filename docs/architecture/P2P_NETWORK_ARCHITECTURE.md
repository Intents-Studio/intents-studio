# Intent Protocol P2P Network Architecture

## Overview
The Intent Protocol's decentralized AI ecosystem is built on a fully peer-to-peer architecture utilizing Distributed Hash Tables (DHT), specifically leveraging Hyperswarm technology. This entirely removes the need for centralized AWS servers, cloud bottlenecks, or paid APIs like OpenAI.

## Node Types

The network is composed of two primary participant types:

### 1. Provider Nodes (The Compute Muscle)
- **Role:** Execute heavy AI inference workloads (LLMs, Diffusion, Transcribing) and serve responses back to the network.
- **Hardware Requirement:** Dedicated servers, Desktop PCs, or Private Clouds with GPU acceleration (Vulkan, Metal, CUDA).
- **Network Registration:** 
  - They run the Intent Protocol Agent CLI (`qvac start-provider`).
  - They announce their presence, loaded models, and pricing structure to the global DHT.
- **Firewall Traversal:** Because the DHT uses sophisticated hole-punching, Provider Nodes do not require static IP addresses. They can run securely behind home routers or private cloud NATs.

### 2. Light Client Nodes (DApps and End Users)
- **Role:** Request AI inference dynamically without downloading heavy weights.
- **Environment:** Web Browsers (Mobile & Desktop), Mobile Apps, and standard web DApps.
- **Execution Flow:**
  1. User interacts with the DApp UI (e.g., typing a prompt).
  2. The DApp connects to the DHT (via WebRTC or WebSocket proxy) and queries for a Provider Node offering the required model.
  3. A direct P2P connection is established.
  4. The DApp delegates the intent and locks up a micro-payment using the user's Web3 wallet (e.g., $0.05 USDT via WDK).
  5. The Provider Node streams the inference tokens or generated image back to the Light Client.

## Key Breakthroughs
- **Zero-Cost Developer Infrastructure:** DApp developers importing the `@intent-protocol/agent-sdk` pay exactly $0 for backend inference. The end-user subsidizes the compute directly via P2P micro-payments.
- **100% Uptime Resilience:** As long as a single Provider Node running a specific model is online anywhere in the world, the entire global network remains operational.
- **Browser-Native E2E:** Websites can act as full participants on the network. A mobile web browser can stream state-of-the-art LLM responses simply by delegating the compute securely over WebRTC.
