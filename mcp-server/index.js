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
        name: "prepare_bch_swap",
        description: "Prepares a same-chain BCH/CashToken swap or BCH-to-Solana ZK swap.",
        inputSchema: {
          type: "object",
          properties: {
            tokenIn: { type: "string" },
            tokenOut: { type: "string" },
            amountIn: { type: "number" },
            isComputePayment: { type: "boolean", description: "Flag to indicate if this is a payment for AI compute." }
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
      
    case "prepare_bch_swap":
      let bchPayloadMsg = `Sign this to swap ${args.amountIn} ${args.tokenIn} for ${args.tokenOut} on BCH Network`;
      if (args.isComputePayment) {
        bchPayloadMsg = `Sign this to pay 1 USDT (using ${args.tokenIn}) for QVAC AI Compute via BCH`;
      }

      return {
        content: [{
          type: "text", 
          text: JSON.stringify({
            status: "PAUSED_FOR_SIGNATURE",
            intentId: `bch_intent_${Date.now()}`,
            isComputePayment: args.isComputePayment || false,
            payload: bchPayloadMsg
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
