// qvac-client.ts
// Communicates with the Electron Main process which securely runs the QVAC engine

export interface ToolCall {
  toolName: string;
  args: any;
}

export interface QvacResponse {
  thought?: string;
  text: string;
  toolCall?: ToolCall;
}

export interface SystemSpecs {
  cpus: number;
  cpuModel: string;
  totalMemoryGB: string;
  freeMemoryGB: string;
  arch: string;
  platform: string;
}

export const getSystemSpecs = async (): Promise<SystemSpecs | null> => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('get-system-specs');
  }
  return {
    cpus: 8,
    cpuModel: 'Mock Browser CPU',
    totalMemoryGB: '16.00',
    freeMemoryGB: '8.00',
    arch: 'x64',
    platform: 'browser'
  };
};

export const loadQvacModel = async (modelSrc: string, mode: 'local' | 'p2p' = 'local') => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('load-model', { modelSrc, mode });
  }
  return { success: true, modelId: `mock-${mode}-${modelSrc}`, mode };
};

export const unloadQvacModel = async () => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('unload-model');
  }
  return { success: true };
};

export const getActiveModel = async () => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('get-active-model');
  }
  return { modelId: null, mode: 'local', providerKey: null };
};

// ── P2P Peer Registry ─────────────────────────────────────────────────────────
export interface Peer {
  publicKey: string;
  alias: string;
  status: 'online' | 'offline' | 'checking';
  lastSeen: number;
}

export const p2pGetPeers = async (): Promise<Peer[]> => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-get-peers');
  }
  return [];
};

export const p2pAddPeer = async (publicKey: string, alias: string) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-add-peer', { publicKey, alias });
  }
  return { success: true, peer: { publicKey, alias, status: 'checking', lastSeen: 0 } };
};

export const p2pRemovePeer = async (publicKey: string) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-remove-peer', { publicKey });
  }
  return { success: true };
};

export const p2pPingPeer = async (publicKey: string) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-ping-peer', { publicKey });
  }
  // Mock: random result
  await new Promise(r => setTimeout(r, 1500));
  const online = Math.random() > 0.3;
  return { online, peer: { publicKey, alias: `Peer-${publicKey.slice(0, 8)}`, status: online ? 'online' : 'offline', lastSeen: online ? Date.now() : 0 } };
};

export const p2pConnectProvider = async (publicKey: string, modelSrc: string) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-connect-provider', { publicKey, modelSrc });
  }
  await new Promise(r => setTimeout(r, 2000));
  return { success: true, modelId: `mock-p2p-${publicKey.slice(0, 8)}`, providerKey: publicKey };
};

export const p2pTestInference = async () => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-test-inference');
  }
  await new Promise(r => setTimeout(r, 2500));
  return { success: true, response: '[MOCK P2P] Hello from remote peer!', latencyMs: 2500 };
};

// ── Local Download with Progress ──────────────────────────────────────────────
export const downloadModel = async (modelSrc: string, totalBytes: number) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('download-model', { modelSrc, totalBytes });
  }
  return { success: true, modelSrc };
};

export const onModelDownloadProgress = (
  callback: (progress: { modelSrc: string; percentage: number; downloaded: number; total: number }) => void
) => {
  if (window.electron && window.electron.ipcRenderer) {
    window.electron.ipcRenderer.on('model-download-progress', (_event: any, data: any) => callback(data));
    return () => window.electron.ipcRenderer.removeAllListeners('model-download-progress');
  }
  return () => {};
};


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
          thought: `Analyzing user intent...\nMatched intent: swap.\nRouting through MCP server.`,
          text: `[MOCK ${modelType.toUpperCase()} MODEL] I will prepare the swap for you via the Intent MCP Server.`,
          toolCall: {
            toolName: 'prepare_swap',
            args: { tokenIn: 'USDT', tokenOut: 'BCH', amountIn: 50 }
          }
        });
      } else {
        resolve({
          thought: `General message received. No specific tools required.`,
          text: `[MOCK ${modelType.toUpperCase()} MODEL] I received your message. I am a fully localized AI agent powered by QVAC.`
        });
      }
    }, 1500);
  });
};
