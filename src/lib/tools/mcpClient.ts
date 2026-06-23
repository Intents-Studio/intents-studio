import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

class MCPManager {
  private client: Client | null = null;
  private transport: StdioClientTransport | null = null;

  async connect(command: string, args: string[]) {
    this.transport = new StdioClientTransport({
      command,
      args,
    });
    this.client = new Client(
      {
        name: 'qvac-agent-client',
        version: '1.0.0',
      },
      {
        capabilities: {
          prompts: {},
          resources: {},
          tools: {},
        },
      }
    );

    await this.client.connect(this.transport);
    console.log(`Connected to MCP server via ${command} ${args.join(' ')}`);
  }

  async listTools() {
    if (!this.client) throw new Error('MCP Client not connected');
    const response = await this.client.request(ListToolsRequestSchema, {});
    return response.tools;
  }

  async callTool(name: string, args: any) {
    if (!this.client) throw new Error('MCP Client not connected');
    const response = await this.client.request(CallToolRequestSchema, {
      name,
      arguments: args,
    });
    return response.content;
  }

  async close() {
    if (this.transport) {
      await this.transport.close();
    }
  }
}

export const mcpManager = new MCPManager();
