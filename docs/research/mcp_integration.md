# Model Context Protocol (MCP) Integration Research

## What is MCP?
The Model Context Protocol (MCP) is an open standard that allows AI agents (like Claude Desktop, cursor, and our Intents Agent) to securely interact with external tools and data sources. Instead of hardcoding all swap logic directly into the frontend or the LLM's prompt, an MCP server defines discrete tools that the LLM can invoke.

## How it applies to Intents Protocol
Currently, our plan was to have the QVAC local model output JSON that the UI reads to perform swaps. While this works, a much more scalable approach—mirroring professional coding agents—is to build an **Intents MCP Server**.

### The Architecture
1. **Intents MCP Server**: A standalone local service (Node.js/Stdio or SSE) that exposes tools like:
   - `get_supported_tokens()`
   - `prepare_swap_intent(tokenIn, tokenOut, amount)`
   - `execute_swap(intentId, signedTransaction)`
2. **The Intents Protocol Agent**: Will act as an **MCP Client**. It connects to the QVAC model and routes the model's tool calls to the MCP Server.
3. **The Magic (WDK Wallet)**: When the MCP Server executes a tool that requires a signature, it will yield an event back to the client (our UI) to pop up the `SignWidget` or `ApproveWidget`. The user signs it via WDK, and the signature is passed back to the MCP server to finalize execution.

## Future-Proofing for Custom DApps
By building our swap logic as an MCP server:
- Our agent uses it natively.
- **Other Agents**: Users can plug our `intents-swap-mcp` into Claude Desktop, Cursor, or any other MCP client!
- **External DApps**: Other developers building AI DApps can connect to our MCP server to instantly give their AI agents the ability to swap tokens across chains, leveraging our WDK wallet infra.
