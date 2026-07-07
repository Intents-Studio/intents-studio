// qvac-client.ts
// Communicates with the Electron Main process which securely runs the QVAC engine

// Static model registry is bundled in the SDK — no RPC/network needed
import type { RegistryItem } from '@qvac/sdk/models';

declare global {
  interface Window {
    electron: any;
  }
}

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

// Module-level active-model state (mirrors the Electron main process)
let activeModelId: string | null = null;
let activeMode: 'local' | 'p2p' = 'local';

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

export const loadQvacModel = async (
  modelSrc: string,
  mode: 'local' | 'p2p' = 'local',
  modelConfig?: import('./modelConfigs').ModelLoadConfig
) => {
  if (window.electron && window.electron.ipcRenderer) {
    const res = await window.electron.ipcRenderer.invoke('load-model', { modelSrc, mode, modelConfig });
    if (!res.success) throw new Error(res.error || 'Failed to load model');
    activeModelId = res.modelId;
    activeMode = res.mode;
    return res;
  }
  
  // BROWSER FALLBACK: Call Local Node Server instead of mock
  console.log('[Browser] Calling local API proxy to load model...');
  const res = await fetch('http://localhost:4000/api/load-model', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ modelId: modelSrc, modelType: 'llm', modelConfig: {} })
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'Failed to load model via API');
  
  activeModelId = data.modelId;
  activeMode = mode;
  return data;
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
  return { modelId: activeModelId, mode: activeMode, providerKey: null };
};

// ── Registry ──────────────────────────────────────────────────────────────────
// The QVAC SDK ships a STATIC, pre-built model list in the package — zero RPC required.
// `RegistryItem` is the canonical type from the SDK.
export type ModelRegistryEntry = RegistryItem;

let _cachedModels: ModelRegistryEntry[] | null = null;

const _loadStaticModels = async (): Promise<ModelRegistryEntry[]> => {
  if (_cachedModels) return _cachedModels;
  // Lazy dynamic import — keeps it out of the initial bundle
  const mod = await import('@qvac/sdk/models');
  _cachedModels = (mod.models as unknown as ModelRegistryEntry[]);
  return _cachedModels;
};

export const getModelRegistryList = async (): Promise<ModelRegistryEntry[]> => {
  // In Electron, try IPC first (Electron main has direct access to the static list too)
  if (window.electron && window.electron.ipcRenderer) {
    try {
      const res = await window.electron.ipcRenderer.invoke('model-registry-list');
      if (res?.success && Array.isArray(res.models) && res.models.length > 0) {
        return res.models as ModelRegistryEntry[];
      }
    } catch (e) {
      console.warn('[qvac-client] IPC registry failed, falling back to bundled registry:', e);
    }
  }
  // Always works — static bundle ships with the SDK
  return _loadStaticModels();
};

// ── Real cache/load state for a single model ─────────────────────────────────
// Distinct from download-progress events (which only cover an in-flight download) —
// this is the at-rest truth for "is this already on disk from a previous session."
export interface ModelCacheFile {
  path: string;
  isCached: boolean;
  actualSize?: number;
  cachedAt?: string;
}

export interface ModelInfo {
  isCached: boolean;
  isLoaded: boolean;
  actualSize?: number;
  cachedAt?: string;
  cacheFiles: ModelCacheFile[];
  quantization?: string;
  params?: string;
}

export const getModelInfo = async (name: string): Promise<ModelInfo | null> => {
  if (window.electron && window.electron.ipcRenderer) {
    const res = await window.electron.ipcRenderer.invoke('get-model-info', { name });
    return res?.success ? (res.info as ModelInfo) : null;
  }
  return null; // browser dev fallback — no on-disk cache to inspect
};

export const showModelInFolder = async (path: string): Promise<boolean> => {
  if (window.electron && window.electron.ipcRenderer) {
    const res = await window.electron.ipcRenderer.invoke('show-model-in-folder', { path });
    return !!res?.success;
  }
  return false;
};

// ── Marketplace & P2P Registry ────────────────────────────────────────────────
export interface MarketplaceListing {
  providerPublicKey: string;
  name: string;
  description: string;
  pricePerRequest: number;
  expectedToken: string;
  paymentWalletAddress: string;
  supportedModels: string[];
  specs: { cpu: string; ram: number; arch: string };
  firewall?: { mode: 'allow' | 'deny'; publicKeys: string[] };
  status: 'online' | 'offline' | 'unknown';
  rating?: number;
  addedAt: number;
}

export const getMarketplaceListings = async (): Promise<MarketplaceListing[]> => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('marketplace-get-listings');
  }
  return [];
};

export const addMarketplaceListing = async (listing: MarketplaceListing) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('marketplace-add-listing', listing);
  }
  return { success: true, listing };
};

export const removeMarketplaceListing = async (publicKey: string) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('marketplace-remove-listing', { publicKey });
  }
  return { success: true };
};

export const getMyListing = async (): Promise<MarketplaceListing | null> => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('marketplace-get-my-listing');
  }
  return null;
};

export const saveMyListing = async (listing: Partial<MarketplaceListing>) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('marketplace-save-my-listing', listing);
  }
  return { success: true };
};

export const p2pPingPeer = async (publicKey: string) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-ping-peer', { publicKey });
  }
  await new Promise(r => setTimeout(r, 1500));
  const online = Math.random() > 0.3;
  return { online, listing: { providerPublicKey: publicKey, status: online ? 'online' : 'offline' } };
};

// Consumer path: loadModel({ delegate: { providerPublicKey, timeout, fallbackToLocal } })
// Per QVAC docs — cold DHT first connect can take 15-45s
export const p2pConnectProvider = async (providerPublicKey: string, modelSrc: string) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-connect-provider', { providerPublicKey, modelSrc });
  }
  await new Promise(r => setTimeout(r, 2000));
  return { success: true, modelId: `mock-p2p-${providerPublicKey.slice(0, 8)}`, providerKey: providerPublicKey };
};

// Provider path: startQVACProvider({ firewall? }) → { publicKey }
// Bind DHT server; consumers connect via the returned publicKey
export const p2pStartProvider = async (opts: { seed?: string; allowedConsumerPublicKey?: string } = {}) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-start-provider', opts);
  }
  return { success: false, error: 'Not in Electron' };
};

export const p2pStopProvider = async () => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-stop-provider');
  }
  return { success: false, error: 'Not in Electron' };
};

export const p2pSubmitPaymentProof = async (publicKey: string, txHash: string, modelSrc: string) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-submit-payment-proof', { publicKey, txHash, modelSrc });
  }
  await new Promise(r => setTimeout(r, 1500));
  return { success: true, modelId: `mock-p2p-${publicKey.slice(0, 8)}`, providerKey: publicKey };
};

export const p2pTestInference = async () => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('p2p-test-inference');
  }
  await new Promise(r => setTimeout(r, 2500));
  return { success: true, response: '[MOCK P2P] Hello from remote peer!', latencyMs: 2500 };
};

// ── Local Download with Progress + Pause/Resume/Cancel ────────────────────────
// Per QVAC docs: downloadAsset() returns a decorated promise with .requestId
// available SYNCHRONOUSLY. The backend sends 'download-registered' immediately
// with the requestId so the UI can wire pause/cancel buttons before the first
// progress event arrives.
//
// Lifecycle:
//   download-model    → start/resume (SDK auto-detects partial file = resume)
//   pause-download    → cancel({ requestId }) — preserves partial file
//   cancel-download   → cancel({ requestId, clearCache:true }) — deletes partial file
//   cancel-inference  → cancel({ requestId }) on the active completion run

export const downloadModel = async (modelSrc: string, totalBytes: number) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('download-model', { modelSrc, totalBytes });
  }
  return { success: true, modelSrc };
};

export const pauseDownload = async (modelSrc: string, requestId?: string) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('pause-download', { modelSrc, requestId });
  }
  return { success: false, error: 'Not in Electron' };
};

export const cancelDownload = async (modelSrc: string, requestId?: string) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('cancel-download', { modelSrc, requestId });
  }
  return { success: false, error: 'Not in Electron' };
};

export const getActiveDownloads = async () => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('get-active-downloads');
  }
  return [];
};

export const cancelInference = async (requestId?: string) => {
  if (window.electron && window.electron.ipcRenderer) {
    return await window.electron.ipcRenderer.invoke('cancel-inference', { requestId });
  }
  return { success: false, error: 'Not in Electron' };
};

export const onModelDownloadProgress = (
  callback: (progress: { modelSrc: string; percentage: number; downloaded: number; total: number; requestId?: string }) => void
) => {
  if (window.electron && window.electron.ipcRenderer) {
    window.electron.ipcRenderer.on('model-download-progress', (_event: any, data: any) => callback(data));
    return () => window.electron.ipcRenderer.removeAllListeners('model-download-progress');
  }
  return () => {};
};

// Fires immediately when a download starts — gives the requestId BEFORE the first progress event
export const onDownloadRegistered = (
  callback: (data: { modelSrc: string; requestId: string }) => void
) => {
  if (window.electron && window.electron.ipcRenderer) {
    window.electron.ipcRenderer.on('download-registered', (_event: any, data: any) => callback(data));
    return () => window.electron.ipcRenderer.removeAllListeners('download-registered');
  }
  return () => {};
};

// Fires when inference starts — gives requestId for the stop button
export const onInferenceStarted = (
  callback: (data: { requestId: string }) => void
) => {
  if (window.electron && window.electron.ipcRenderer) {
    window.electron.ipcRenderer.on('inference-started', (_event: any, data: any) => callback(data));
    return () => window.electron.ipcRenderer.removeAllListeners('inference-started');
  }
  return () => {};
};

// Fires per content token as the model streams a response
export const onQvacToken = (callback: (text: string) => void) => {
  if (window.electron && window.electron.ipcRenderer) {
    window.electron.ipcRenderer.on('qvac-token', (_event: any, text: string) => callback(text));
    return () => window.electron.ipcRenderer.removeAllListeners('qvac-token');
  }
  return () => {};
};

// Fires per reasoning/"thinking" token (Qwen3-style <think> blocks)
export const onQvacThinking = (callback: (text: string) => void) => {
  if (window.electron && window.electron.ipcRenderer) {
    window.electron.ipcRenderer.on('qvac-thinking', (_event: any, text: string) => callback(text));
    return () => window.electron.ipcRenderer.removeAllListeners('qvac-thinking');
  }
  return () => {};
};

// Fires once when the stream ends — { stats } on success or { error }
export const onQvacStreamDone = (
  callback: (data: { stats?: any; error?: string }) => void
) => {
  if (window.electron && window.electron.ipcRenderer) {
    window.electron.ipcRenderer.on('qvac-stream-done', (_event: any, data: any) => callback(data));
    return () => window.electron.ipcRenderer.removeAllListeners('qvac-stream-done');
  }
  return () => {};
};

export const qvacChat = async (message: string, modality: 'text' | 'image' | 'translation' | 'voice' | 'embedding' = 'text'): Promise<{ thought: string; text: string; toolCall?: any }> => {
  if (window.electron && window.electron.ipcRenderer) {
    const res = await window.electron.ipcRenderer.invoke('qvac-chat', { message, modality });
    return res;
  }
  
  // BROWSER FALLBACK: Call Local Node Server instead of mock
  console.log('[Browser] Calling local API proxy for chat...');
  const res = await fetch('http://localhost:4000/api/completion', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ modelId: activeModelId, messages: [{ role: 'user', content: message }] })
  });
  const data = await res.json();
  if (!data.success) throw new Error(data.error || 'Failed to generate response via API');
  return {
    thought: data.thought || 'Inference successful',
    text: data.content
  };
};

// ── Local Inference Server (Mode A) ─────────────────────────────────────────
// Exposes the loaded QVAC model over OpenAI-/Anthropic-compatible HTTP so that
// external tools (Cursor, Antigravity, Continue, Cline, Zed, Claude Code) can
// consume it. See docs/architecture/LOCAL_MODEL_SERVER.md.

export interface LocalServerConfig {
  port: number;
  host: '127.0.0.1' | '0.0.0.0';
  apiKey: string;
  requireApiKey: boolean;
  corsAllowlist: boolean;
}

export interface LocalServerStatus {
  running: boolean;
  url: string;              // reachable base URL, e.g. http://127.0.0.1:5230
  config: LocalServerConfig;
  tunnelUrl: string | null; // public HTTPS URL when a tunnel is active
  requestsServed: number;
  loadedModelId: string | null;
  origin: 'local' | 'p2p' | null;
}

export interface ServerLogLine {
  ts: number;
  level: 'info' | 'ok' | 'req' | 'warn' | 'error';
  method?: string;
  message: string;
}

const DEFAULT_SERVER_CONFIG: LocalServerConfig = {
  port: 5230,
  host: '127.0.0.1',
  apiKey: 'qvac-sk-local',
  requireApiKey: true,
  corsAllowlist: true,
};

// Browser/dev fallback state so the Developer tab renders without Electron
let _mockServer: LocalServerStatus = {
  running: false,
  url: 'http://127.0.0.1:5230',
  config: { ...DEFAULT_SERVER_CONFIG },
  tunnelUrl: null,
  requestsServed: 0,
  loadedModelId: null,
  origin: null,
};

const hasIPC = () => !!(window.electron && window.electron.ipcRenderer);

export const getLocalServerStatus = async (): Promise<LocalServerStatus> => {
  if (hasIPC()) return await window.electron.ipcRenderer.invoke('local-server-status');
  return { ..._mockServer, loadedModelId: activeModelId, origin: activeModelId ? activeMode : null };
};

export const startLocalServer = async (config?: Partial<LocalServerConfig>): Promise<LocalServerStatus> => {
  if (hasIPC()) return await window.electron.ipcRenderer.invoke('local-server-start', config ?? {});
  _mockServer = {
    ..._mockServer,
    running: true,
    config: { ..._mockServer.config, ...config },
    loadedModelId: activeModelId,
    origin: activeModelId ? activeMode : 'local',
  };
  return _mockServer;
};

export const stopLocalServer = async (): Promise<LocalServerStatus> => {
  if (hasIPC()) return await window.electron.ipcRenderer.invoke('local-server-stop');
  _mockServer = { ..._mockServer, running: false, tunnelUrl: null };
  return _mockServer;
};

export const updateLocalServerConfig = async (config: Partial<LocalServerConfig>): Promise<LocalServerStatus> => {
  if (hasIPC()) return await window.electron.ipcRenderer.invoke('local-server-config', config);
  const host = config.host ?? _mockServer.config.host;
  const port = config.port ?? _mockServer.config.port;
  const lanIp = '192.168.1.24';
  _mockServer = {
    ..._mockServer,
    config: { ..._mockServer.config, ...config },
    url: `http://${host === '0.0.0.0' ? lanIp : '127.0.0.1'}:${port}`,
  };
  return _mockServer;
};

export const startServerTunnel = async (): Promise<{ tunnelUrl: string }> => {
  if (hasIPC()) return await window.electron.ipcRenderer.invoke('local-server-tunnel-start');
  await new Promise(r => setTimeout(r, 900));
  const url = 'https://intents-q7x2.trycloudflare.com/v1';
  _mockServer = { ..._mockServer, tunnelUrl: url };
  return { tunnelUrl: url };
};

export const stopServerTunnel = async (): Promise<{ success: boolean }> => {
  if (hasIPC()) return await window.electron.ipcRenderer.invoke('local-server-tunnel-stop');
  _mockServer = { ..._mockServer, tunnelUrl: null };
  return { success: true };
};

export const regenerateServerApiKey = async (): Promise<{ apiKey: string }> => {
  if (hasIPC()) return await window.electron.ipcRenderer.invoke('local-server-regen-key');
  const key = 'qvac-sk-' + Math.random().toString(16).slice(2, 6) + '…' + Math.random().toString(16).slice(2, 6);
  _mockServer = { ..._mockServer, config: { ..._mockServer.config, apiKey: key } };
  return { apiKey: key };
};

export const onLocalServerLog = (callback: (line: ServerLogLine) => void) => {
  if (hasIPC()) {
    window.electron.ipcRenderer.on('local-server-log', (_e: any, line: ServerLogLine) => callback(line));
    return () => window.electron.ipcRenderer.removeAllListeners('local-server-log');
  }
  return () => {};
};

// Exercises the server's own /v1/embeddings HTTP route — a real round trip through
// the same surface an external tool would hit, not an IPC shortcut. Used by the
// Developer tab's Embeddings Playground.
export const testLocalEmbeddings = async (
  model: string,
  input: string | string[]
): Promise<{ ok: boolean; data?: number[][]; usage?: { total_tokens: number }; error?: string }> => {
  const status = await getLocalServerStatus();
  if (!status.running) return { ok: false, error: 'Local server is not running — start it above first.' };
  try {
    const res = await fetch(`${status.url}/v1/embeddings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${status.config.apiKey}` },
      body: JSON.stringify({ model, input }),
    });
    const json = await res.json();
    if (!res.ok) return { ok: false, error: json?.error?.message ?? `HTTP ${res.status}` };
    return { ok: true, data: json.data.map((d: { embedding: number[] }) => d.embedding), usage: json.usage };
  } catch (e: any) {
    return { ok: false, error: e?.message ?? String(e) };
  }
};

// ── Dynamic Modality & Hardware Routing ─────────────────────────────────────
export type Modality = 'text' | 'image' | 'translation' | 'voice' | 'embedding';

export const parseIntentModality = (message: string): Modality => {
  const lowerMsg = message.toLowerCase();
  if (lowerMsg.includes('generate image') || lowerMsg.includes('draw') || lowerMsg.includes('picture of')) {
    return 'image';
  }
  if (lowerMsg.includes('translate')) {
    return 'translation';
  }
  if (lowerMsg.includes('voice') || lowerMsg.includes('speak') || lowerMsg.includes('tts')) {
    return 'voice';
  }
  return 'text';
};

export const autoSelectModel = async (
  message: string, 
  systemSpecs: SystemSpecs | null, 
  registry: ModelRegistryEntry[]
): Promise<{ mode: 'local' | 'p2p', modality: Modality, requiredRamGB: number, model: ModelRegistryEntry | null }> => {
  const modality = parseIntentModality(message);
  
  // Filter registry based on modality
  let candidateModels = registry;
  if (modality === 'image') {
    candidateModels = registry.filter(m => m.addon === 'diffusion');
  } else if (modality === 'translation') {
    candidateModels = registry.filter(m => m.addon === 'llm' && m.name.toLowerCase().includes('qwen')); // Qwen is good for multi-lingual
  } else if (modality === 'voice') {
    candidateModels = registry.filter(m => m.addon === 'tts');
  } else {
    candidateModels = registry.filter(m => m.addon === 'llm');
  }

  // Sort by size (largest first for "advanced")
  candidateModels.sort((a, b) => b.expectedSize - a.expectedSize);
  
  const selectedModel = candidateModels.length > 0 ? candidateModels[0] : null;
  if (!selectedModel) {
    return { mode: 'p2p', modality, requiredRamGB: 0, model: null }; // Fallback
  }

  // Hardware check
  // Rule: Required RAM = model.expectedSize * 1.5
  const requiredRamGB = (selectedModel.expectedSize * 1.5) / 1e9;
  const freeRamGB = systemSpecs ? parseFloat(systemSpecs.freeMemoryGB) : 4; // default to 4 if unknown

  if (freeRamGB >= requiredRamGB) {
    return { mode: 'local', modality, requiredRamGB, model: selectedModel };
  } else {
    // Hardware too weak for this advanced model, fallback to P2P premium
    return { mode: 'p2p', modality, requiredRamGB, model: selectedModel };
  }
};
