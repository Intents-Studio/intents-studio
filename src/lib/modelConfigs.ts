// Per-model load configuration (context length, GPU offload, device) — persisted so
// a user's tuning for a given model survives across app restarts. Keyed by modelId.

const STORAGE_KEY = 'ip.model-configs.v1';

export interface ModelLoadConfig {
  /** Context window size in tokens. QVAC default: 1024. */
  ctx_size?: number;
  /** Number of transformer layers offloaded to GPU. QVAC default: 99 (effectively "all"). */
  gpu_layers?: number;
  /** Inference device. QVAC default: 'gpu' (falls back to CPU if unavailable). */
  device?: 'gpu' | 'cpu';
}

export const MODEL_CONFIG_DEFAULTS: Required<ModelLoadConfig> = {
  ctx_size: 1024,
  gpu_layers: 99,
  device: 'gpu',
};

type Store = Record<string, ModelLoadConfig>;

function readStore(): Store {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

function writeStore(store: Store): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(store));
  } catch {
    /* storage unavailable — non-fatal */
  }
}

export function getModelConfig(modelId: string): ModelLoadConfig {
  return readStore()[modelId] ?? {};
}

export function saveModelConfig(modelId: string, config: ModelLoadConfig): void {
  const store = readStore();
  store[modelId] = config;
  writeStore(store);
}
