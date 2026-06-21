// qvac-client.ts
// Communicates with the Electron Main process which securely runs the QVAC engine

export interface ToolCall {
  toolName: string;
  args: any;
}

export interface QvacResponse {
  text: string;
  toolCall?: ToolCall;
}

export const qvacChat = async (message: string, modelType: 'local' | 'qvac'): Promise<QvacResponse> => {
  if (window.electron && window.electron.ipcRenderer) {
    // We are in the Electron environment
    return await window.electron.ipcRenderer.invoke('qvac-chat', { message, modelType });
  } else {
    // Development fallback (when running purely in browser without Electron)
    return mockQvacEngine(message, modelType);
  }
};

const mockQvacEngine = async (message: string, modelType: 'local' | 'qvac'): Promise<QvacResponse> => {
  return new Promise((resolve) => {
    setTimeout(() => {
      const lowerMsg = message.toLowerCase();
      if (lowerMsg.includes('swap')) {
        resolve({
          text: `[${modelType.toUpperCase()} MODEL] I will prepare the swap for you via the Intent MCP Server.`,
          toolCall: {
            toolName: 'prepare_swap',
            args: { tokenIn: 'USDT', tokenOut: 'BCH', amountIn: 50 }
          }
        });
      } else {
        resolve({
          text: `[${modelType.toUpperCase()} MODEL] I received your message. I am a fully localized AI agent powered by QVAC.`
        });
      }
    }, 1500);
  });
};
