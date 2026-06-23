import * as fs from 'fs';
import * as path from 'path';

// Define the FS Tools available to the Agent

export const fsToolSchemas = [
  {
    name: 'readFile',
    description: 'Read the contents of a file. Returns the file content as a string.',
    input_schema: {
      type: 'object',
      properties: {
        absolutePath: { type: 'string', description: 'Absolute path to the file' }
      },
      required: ['absolutePath']
    }
  },
  {
    name: 'writeFile',
    description: 'Write content to a file. Overwrites the file if it exists.',
    input_schema: {
      type: 'object',
      properties: {
        absolutePath: { type: 'string', description: 'Absolute path to the file' },
        content: { type: 'string', description: 'Content to write' }
      },
      required: ['absolutePath', 'content']
    }
  },
  {
    name: 'listFiles',
    description: 'List contents of a directory.',
    input_schema: {
      type: 'object',
      properties: {
        dirPath: { type: 'string', description: 'Absolute directory path' }
      },
      required: ['dirPath']
    }
  }
];

export async function executeFsTool(toolName: string, args: any): Promise<string> {
  try {
    switch (toolName) {
      case 'readFile':
        return fs.readFileSync(args.absolutePath, 'utf-8');
      
      case 'writeFile':
        fs.writeFileSync(args.absolutePath, args.content, 'utf-8');
        return `Successfully wrote to ${args.absolutePath}`;
      
      case 'listFiles':
        const files = fs.readdirSync(args.dirPath, { withFileTypes: true });
        return files.map(f => `${f.isDirectory() ? '[DIR]' : '[FILE]'} ${f.name}`).join('\n');
      
      default:
        throw new Error(`Unknown FS tool: ${toolName}`);
    }
  } catch (error: any) {
    return `Error executing ${toolName}: ${error.message}`;
  }
}
