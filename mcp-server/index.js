import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";

// Initialize the Intents Swap MCP Server
const server = new Server(
  {
    name: "intents-swap-mcp",
    version: "1.0.0",
  },
  {
    capabilities: {
      tools: {},
    },
  }
);

// Register Tools
server.setRequestHandler(ListToolsRequestSchema, async () => {
  return {
    tools: [
      {
        name: "get_supported_tokens",
        description: "Returns the list of supported tokens for intent swaps across all chains.",
        inputSchema: {
          type: "object",
          properties: {},
          required: [],
        },
      },
      {
        name: "prepare_swap",
        description: "Prepares a cross-chain intent swap and generates the payload for the WDK wallet to sign.",
        inputSchema: {
          type: "object",
          properties: {
            tokenIn: { type: "string" },
            tokenOut: { type: "string" },
            amountIn: { type: "number" },
          },
          required: ["tokenIn", "tokenOut", "amountIn"],
        },
      },
      {
        name: "execute_intent",
        description: "Executes an intent after WDK wallet signature is obtained.",
        inputSchema: {
          type: "object",
          properties: {
            intentId: { type: "string" },
            signature: { type: "string" },
          },
          required: ["intentId", "signature"],
        },
      }
    ],
  };
});

// Handle Tool Execution
server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  switch (name) {
    case "get_supported_tokens":
      return {
        content: [{ type: "text", text: JSON.stringify(["BCH", "USDT", "SOL", "ETH"]) }],
      };
      
    case "prepare_swap":
      // In production, this talks to cashtoken-relayer and bsc-bch-server
      return {
        content: [{
          type: "text", 
          text: JSON.stringify({
            status: "PAUSED_FOR_SIGNATURE",
            intentId: `intent_${Date.now()}`,
            payload: `Sign this to swap ${args.amountIn} ${args.tokenIn} for ${args.tokenOut}`
          })
        }],
      };

    case "execute_intent":
      return {
        content: [{ type: "text", text: `Success: Intent ${args.intentId} broadcasted to the network via WDK.` }],
      };

    default:
      throw new Error(`Tool not found: ${name}`);
  }
});

// Start the server using Stdio (standard input/output for MCP)
async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Intents MCP Server running on stdio");
}

main().catch((error) => {
  console.error("Server error:", error);
  process.exit(1);
});
