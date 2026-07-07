// Ambient types for server.js — kept as a plain-JS module (see its own header
// comment) so it stays Electron-loadable with no build step; this sibling .d.ts
// gives TypeScript consumers (src/cli-serve.ts) real type-checking on the import
// instead of an implicit-any or a suppressed error.

export interface LocalServerEngine {
  getSdk(): Promise<any>;
  getActiveModelId(): string | null;
  getMode(): 'local' | 'p2p';
  getModels(): any[];
  loadModel?(modelSrc: string): Promise<string>;
  log?(line: { level: string; message: string; method?: string }): void;
}

export interface LocalServerConfig {
  port: number;
  host: '127.0.0.1' | '0.0.0.0';
  apiKey: string;
  requireApiKey: boolean;
  corsAllowlist: boolean;
}

export interface LocalServerStatus {
  running: boolean;
  url: string;
  config: LocalServerConfig;
  tunnelUrl: string | null;
  requestsServed: number;
  loadedModelId: string | null;
  origin: 'local' | 'p2p' | null;
}

export function init(engine: LocalServerEngine): void;
export function getStatus(): LocalServerStatus;
export function updateConfig(patch?: Partial<LocalServerConfig>): LocalServerStatus;
export function regenerateApiKey(): { apiKey: string };
export function start(overrides?: Partial<LocalServerConfig>): Promise<LocalServerStatus>;
export function stop(): Promise<LocalServerStatus>;
export function startTunnel(): Promise<{ tunnelUrl: string | null; error?: string }>;
export function stopTunnel(): { success: boolean };
