# Architectural Breakthroughs & Conversational Notes
**Date:** June 2026

## 1. The Local AI Engine Pivot
- **Context:** We realized that an agent strictly reliant on centralized API keys (OpenAI/Anthropic) goes against the decentralized ethos of the Intent Protocol.
- **Breakthrough:** Integrated `@qvac/sdk` natively into the Electron backend. The agent can now download massive `.gguf` weight files and execute models (like QWEN) entirely on local RAM/VRAM.

## 2. The Interactive CLI (`src/cli.ts`)
- **Context:** User requested terminal parity with Anthropic's Claude Code.
- **Breakthrough:** Extracted the inference loop into a standalone Node script. Using Node's `readline` and ANSI styling, we built an interactive REPL that doesn't require compiling Electron. This is vital for running headless Provider Nodes on private cloud instances.

## 3. Tool Calling & The `.intent` Workspace
- **Context:** How does the agent edit files and interact with the codebase like Claude does with `.claude`?
- **Breakthrough:** Implemented a recursive Tool Loop. By defining JSON schemas for tools like `readFile` and `writeFile`, the agent emits a structured intent, the Node backend executes the filesystem modification, and loops the result back to the model.
- **The `.intent` Folder:** Architected a localized "brain" directory. Every project the agent runs in will have a `.intent/config.json` and `context.md`, ensuring the agent immediately adapts its system prompt to the specific repository it is in.

## 4. MCP Servers Integration
- **Context:** We need the agent to execute real Web3 swaps without hardcoding wallet logic.
- **Breakthrough:** Brought in `@modelcontextprotocol/sdk`. By establishing an `MCPManager`, the agent can dynamically spin up Intent Protocol MCP servers locally via stdio, read their tools, and pass them seamlessly into the QVAC tool loop.

## 5. Browser E2E & VS Code Compatibility
- **Context:** Browsers struggle to execute raw AI binaries. How do we keep the web frontend decentralized?
- **Breakthrough:** Built a local Express API proxy (`src/server.ts`). The React frontend connects to `http://localhost:4000/api/...` when Electron isn't present. 
- **Expansion (Phase 6):** By structuring this API proxy to mimic OpenAI's `/v1/chat/completions` spec, we realized we can force existing IDEs (like VS Code with Cursor/Continue.dev) to route their traffic entirely through our P2P network instead of paying OpenAI.

## 6. The Private Cloud DHT
- **Context:** Can someone run a server on AWS and join the P2P network?
- **Breakthrough:** Yes. Because the network utilizes Hyperswarm's Distributed Hash Table (DHT), nodes don't need static IPs. They use advanced hole-punching to traverse NATs and Firewalls. Private cloud owners can instantly spin up `qvac start-provider` and begin passively earning crypto from DApp requests hitting their node.
