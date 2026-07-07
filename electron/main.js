// ─────────────────────────────────────────────────────────────────────────────
// Intents Protocol Agent — Electron Main Process
// Real QVAC SDK integration with streaming tokens + status events
// API Reference: https://docs.qvac.tether.io/ai-capabilities/text-generation
// ─────────────────────────────────────────────────────────────────────────────

import { app, BrowserWindow, ipcMain, shell } from 'electron';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
import * as localServer from './local-server/server.js';

// Disable sandbox for QVAC native worker compatibility on Windows
app.commandLine.appendSwitch('no-sandbox');

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// ── State ─────────────────────────────────────────────────────────────────────
let mainWindow = null;
let activeQvacModelId = null;   // string modelId returned by loadModel()
let currentInferenceMode = 'local';
let connectedProviderKey = null;

// In-memory registries
const peerRegistry = new Map();
const marketplaceListings = new Map();

// Protocol constants
const PROTOCOL_FEE_PERCENT = 2;
const PROTOCOL_TREASURY_ADDRESS = 'bitcoincash:qprotocol...treasury000';

// ── Helpers ───────────────────────────────────────────────────────────────────
/**
 * Push a structured status event to the renderer.
 * stage: 'info' | 'success' | 'warning' | 'error' | 'progress'
 */
function sendStatus(stage, message, data = {}) {
  mainWindow?.webContents.send('qvac-status', { stage, message, data, ts: Date.now() });
  console.log(`[QVAC ${stage.toUpperCase()}] ${message}`, Object.keys(data).length ? data : '');
}

function getMarketplaceStorePath() {
  return path.join(app.getPath('userData'), 'marketplace-listings.json');
}

function getMyListingPath() {
  return path.join(app.getPath('userData'), 'my-provider-listing.json');
}

function loadMarketplaceFromDisk() {
  try {
    const storePath = getMarketplaceStorePath();
    if (fs.existsSync(storePath)) {
      const data = JSON.parse(fs.readFileSync(storePath, 'utf8'));
      data.forEach(listing => {
        listing.status = 'unknown';
        marketplaceListings.set(listing.providerPublicKey, listing);
      });
      console.log(`[Marketplace] Loaded ${data.length} listings from disk`);
    }
  } catch (e) {
    console.error('[Marketplace] Failed to load listings from disk', e);
  }
}

function saveMarketplaceToDisk() {
  try {
    fs.writeFileSync(getMarketplaceStorePath(), JSON.stringify(Array.from(marketplaceListings.values()), null, 2), 'utf8');
  } catch (e) {
    console.error('[Marketplace] Failed to save listings to disk', e);
  }
}

// ── Window ────────────────────────────────────────────────────────────────────
function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 860,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL || 'http://localhost:5174';
  if (!app.isPackaged) {
    mainWindow.loadURL(devServerUrl);
    mainWindow.webContents.openDevTools(); // Open DevTools to help with debugging
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

// ── QVAC SDK (lazy import) ────────────────────────────────────────────────────
let _sdk = null;
let _staticModels = [];

async function getSDK() {
  if (_sdk) return _sdk;
  try {
    sendStatus('info', 'Initializing QVAC local AI runtime...');
    _sdk = await import('@qvac/sdk');

    // Load static model registry from the SDK bundle
    try {
      const modMod = await import('@qvac/sdk/models');
      _staticModels = Array.isArray(modMod.models) ? modMod.models : [];
      sendStatus('success', `QVAC SDK ready. ${_staticModels.length} models available in registry.`);
    } catch (e) {
      sendStatus('warning', `QVAC SDK loaded but could not read model registry: ${e.message}`);
    }
    return _sdk;
  } catch (e) {
    sendStatus('error', `QVAC SDK failed to load: ${e.message}. Check that native binary is present.`);
    console.error('[QVAC SDK] Import error:', e);
    return null;
  }
}

// ── App Ready ─────────────────────────────────────────────────────────────────
app.whenReady().then(async () => {
  createWindow();
  loadMarketplaceFromDisk();

  // ── Local Inference Server (Mode A) ───────────────────────────────────────────
  // Binds the OpenAI-/Anthropic-compatible HTTP surface to the app's active model
  // and the same sdk.completion() loop the chat UI uses.
  localServer.init({
    getSdk: getSDK,
    getActiveModelId: () => activeQvacModelId,
    getMode: () => currentInferenceMode,
    getModels: () => _staticModels,
    loadModel: async (modelSrc) => {
      const sdk = await getSDK();
      if (!sdk?.loadModel) throw new Error('QVAC SDK not ready');
      // 'llamacpp-completion' is the non-deprecated form of the 'llm' alias
      const modelId = await sdk.loadModel({ modelSrc, modelType: 'llamacpp-completion' });
      activeQvacModelId = modelId;
      currentInferenceMode = 'local';
      return modelId;
    },
    log: (line) => mainWindow?.webContents.send('local-server-log', line),
  });

  // Load devrel context for AI system prompt
  let contextData = '';
  try {
    const contextPath = path.join(__dirname, '../devrel-agent-context/README.md');
    if (fs.existsSync(contextPath)) {
      contextData = fs.readFileSync(contextPath, 'utf8');
      console.log('[Context] devrel-agent-context loaded');
    }
  } catch (e) {
    console.error('[Context] Failed to load context', e);
  }

  // Pre-load SDK eagerly after window renders
  mainWindow.webContents.once('did-finish-load', () => {
    getSDK().catch(console.error);
  });

  // ── System Specs ─────────────────────────────────────────────────────────────
  ipcMain.handle('get-system-specs', () => ({
    cpus: os.cpus().length,
    cpuModel: os.cpus()[0]?.model || 'Unknown',
    totalMemoryGB: (os.totalmem() / 1024 / 1024 / 1024).toFixed(2),
    freeMemoryGB: (os.freemem() / 1024 / 1024 / 1024).toFixed(2),
    arch: os.arch(),
    platform: os.platform()
  }));

  // ── Model Registry ────────────────────────────────────────────────────────────
  ipcMain.handle('model-registry-list', async () => {
    // Try bundled static list first (zero network)
    if (_staticModels.length > 0) {
      return { success: true, models: _staticModels };
    }
    const sdk = await getSDK();
    if (!sdk) return { success: false, error: 'SDK not available', models: [] };

    // Try dynamic RPC registry
    if (sdk.modelRegistryList) {
      try {
        const list = await sdk.modelRegistryList();
        return { success: true, models: Array.isArray(list) ? list : [] };
      } catch (e) {
        return { success: false, error: e.message, models: [] };
      }
    }
    return { success: false, error: 'modelRegistryList not available', models: [] };
  });

  // ── Model Info (real cache/load state — for the Models detail pane) ───────────
  // Docs: getModelInfo({ name }) → { isCached, isLoaded, actualSize, cachedAt,
  // cacheFiles: [{ path, isCached, actualSize, cachedAt }], ... }. Distinct from the
  // download-progress events, which only cover an in-flight download — this is the
  // at-rest truth for "is this already on disk from a previous session."
  ipcMain.handle('get-model-info', async (event, { name }) => {
    const sdk = await getSDK();
    if (!sdk?.getModelInfo) return { success: false, error: 'getModelInfo not available' };
    try {
      const info = await sdk.getModelInfo({ name });
      return { success: true, info };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // ── Reveal a cached model file in the OS file explorer ─────────────────────────
  // There is no SDK API to delete an already-downloaded model's weight file (only
  // cancel-during-download and unrelated KV-cache deletion exist) — this lets the
  // user find and remove it manually instead of the app pretending it can.
  ipcMain.handle('show-model-in-folder', (event, { path: filePath }) => {
    if (!filePath) return { success: false, error: 'No path provided' };
    try {
      shell.showItemInFolder(filePath);
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // ── Download Lifecycle State ───────────────────────────────────────────────────
  // Per the QVAC docs: downloadAsset() returns a decorated promise with .requestId
  // available synchronously BEFORE await resolves. This lets us wire pause/cancel
  // to a stop button immediately without waiting for the first progress event.
  //
  // cancel({ requestId })               → pause (preserves partial file for resume)
  // cancel({ requestId, clearCache:true }) → discard partial file
  // cancel({ modelId })                 → broad sweep (for inference cancellation)
  //
  // Resume = simply call downloadAsset() again — SDK auto-detects partial file.
  //
  // Ref: https://docs.qvac.tether.io/models/download-lifecycle/

  const activeDownloads = new Map(); // modelSrc → { requestId, promise }
  const activeInferenceRun = { run: null }; // current completion() run for cancel

  // ── Download Model (with pause/resume support) ────────────────────────────────
  ipcMain.handle('download-model', async (event, { modelSrc, totalBytes }) => {
    const sdk = await getSDK();
    if (!sdk?.downloadAsset) {
      sendStatus('error', 'QVAC SDK not ready — cannot download');
      return { success: false, error: 'QVAC SDK not available' };
    }

    // If there's already an active download for this modelSrc, return its requestId
    if (activeDownloads.has(modelSrc)) {
      const existing = activeDownloads.get(modelSrc);
      sendStatus('info', `Download already in progress: ${modelSrc} (requestId: ${existing.requestId})`);
      return { success: true, requestId: existing.requestId, alreadyRunning: true };
    }

    sendStatus('info', `▸ Starting download: ${modelSrc}`);

    try {
      let lastPct = -1;

      // KEY: downloadAsset returns a decorated promise — .requestId is available
      // SYNCHRONOUSLY before await, so we can wire cancel buttons immediately.
      const downloadOp = sdk.downloadAsset({
        assetSrc: modelSrc,
        onProgress: (p) => {
          const pct = Math.round(p.percentage ?? ((p.downloaded / (p.total || totalBytes || 1)) * 100));
          const dl = p.downloaded ?? 0;
          const tot = p.total ?? totalBytes ?? 0;

          if (pct !== lastPct) {
            lastPct = pct;
            mainWindow?.webContents.send('model-download-progress', {
              modelSrc,
              percentage: pct,
              downloaded: dl,
              total: tot,
              requestId: downloadOp.requestId,
              shardInfo: p.shardInfo ?? null,
              fileSetInfo: p.fileSetInfo ?? null,
            });

            if (pct % 10 === 0 || pct >= 100) {
              const dlMB = (dl / 1e6).toFixed(0);
              const totMB = (tot / 1e6).toFixed(0);
              sendStatus('progress', `Download ${pct}% — ${dlMB}/${totMB} MB`, { modelSrc, pct });
            }
          }
        }
      });

      // Store requestId synchronously — available before await!
      const requestId = downloadOp.requestId;
      activeDownloads.set(modelSrc, { requestId, promise: downloadOp });
      sendStatus('info', `Download registered — requestId: ${requestId}`);

      // Send requestId to renderer immediately so it can wire up pause/cancel
      mainWindow?.webContents.send('download-registered', { modelSrc, requestId });

      // Now await completion
      await downloadOp;

      activeDownloads.delete(modelSrc);
      sendStatus('success', `✅ Download complete: ${modelSrc}`);
      return { success: true, modelSrc, requestId };

    } catch (e) {
      activeDownloads.delete(modelSrc);

      // Cancelled = paused (partial file preserved for resume)
      if (e?.message?.includes('cancelled') || e?.code === 52419) {
        sendStatus('info', `⏸ Download paused: ${modelSrc} — partial file saved, resume with same call`);
        return { success: false, paused: true, modelSrc, error: 'Download paused — call download-model again to resume' };
      }

      sendStatus('error', `Download failed: ${e.message}`, { modelSrc });
      return { success: false, error: e.message };
    }
  });

  // ── Pause Download ─────────────────────────────────────────────────────────────
  // Cancels by requestId — PRESERVES partial file. Call download-model again to resume.
  ipcMain.handle('pause-download', async (event, { modelSrc, requestId: overrideId }) => {
    const sdk = await getSDK();
    if (!sdk?.cancel) return { success: false, error: 'SDK cancel not available' };

    const entry = activeDownloads.get(modelSrc);
    const rid = overrideId || entry?.requestId;
    if (!rid) return { success: false, error: 'No active download found for this model' };

    sendStatus('info', `⏸ Pausing download: ${modelSrc} (requestId: ${rid})`);
    try {
      await sdk.cancel({ requestId: rid }); // preserves partial file
      activeDownloads.delete(modelSrc);
      sendStatus('success', `Download paused — partial file kept for resume`);
      return { success: true, paused: true, requestId: rid };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // ── Cancel Download (Discard) ──────────────────────────────────────────────────
  // Cancels by requestId WITH clearCache:true — DELETES the partial file.
  ipcMain.handle('cancel-download', async (event, { modelSrc, requestId: overrideId }) => {
    const sdk = await getSDK();
    if (!sdk?.cancel) return { success: false, error: 'SDK cancel not available' };

    const entry = activeDownloads.get(modelSrc);
    const rid = overrideId || entry?.requestId;
    if (!rid) return { success: false, error: 'No active download found for this model' };

    sendStatus('info', `🗑 Cancelling and discarding download: ${modelSrc} (requestId: ${rid})`);
    try {
      await sdk.cancel({ requestId: rid, clearCache: true }); // discards partial file
      activeDownloads.delete(modelSrc);
      sendStatus('success', `Download cancelled and partial file deleted`);
      return { success: true, cancelled: true, requestId: rid };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // ── Get Active Downloads ───────────────────────────────────────────────────────
  ipcMain.handle('get-active-downloads', () => {
    return Array.from(activeDownloads.entries()).map(([modelSrc, { requestId }]) => ({
      modelSrc,
      requestId,
    }));
  });

  // ── Cancel Inference ───────────────────────────────────────────────────────────
  // Cancels the current streaming completion by requestId (targeted cancel).
  // Falls back to broad cancel by modelId if no requestId is available.
  ipcMain.handle('cancel-inference', async (event, { requestId: overrideId } = {}) => {
    const sdk = await getSDK();
    if (!sdk?.cancel) return { success: false, error: 'SDK cancel not available' };

    const rid = overrideId || activeInferenceRun.run?.requestId;

    if (rid) {
      sendStatus('info', `🛑 Cancelling inference (requestId: ${rid})`);
      try {
        await sdk.cancel({ requestId: rid });
        sendStatus('success', 'Inference cancelled');
        return { success: true, requestId: rid };
      } catch (e) {
        return { success: false, error: e.message };
      }
    } else if (activeQvacModelId) {
      // Broad cancel by modelId as fallback
      sendStatus('info', `🛑 Broad cancel on model: ${activeQvacModelId}`);
      try {
        await sdk.cancel({ modelId: activeQvacModelId });
        sendStatus('success', 'Inference cancelled (broad)');
        return { success: true, modelId: activeQvacModelId };
      } catch (e) {
        return { success: false, error: e.message };
      }
    }

    return { success: false, error: 'No active inference to cancel' };
  });



  // ── Load Model ────────────────────────────────────────────────────────────────
  // Docs: loadModel({ modelSrc, modelType, modelConfig, onProgress }) → string modelId
  // ── Load Model (local OR delegated P2P) ───────────────────────────────────────
  // Per QVAC docs:
  //   Local:   loadModel({ modelSrc, modelType, onProgress })
  //   P2P:     loadModel({ modelSrc, delegate: { providerPublicKey, timeout, fallbackToLocal } })
  // Both return Promise<string> & { requestId } — decorated promise pattern.
  // Cold-DHT first connect can take 15–45s — use timeout: 60_000 on first call.
  ipcMain.handle('load-model', async (event, { modelSrc, mode, providerPublicKey, modelConfig }) => {
    try {
      currentInferenceMode = mode === 'p2p' ? 'p2p' : 'local';

      const sdk = await getSDK();
      if (!sdk?.loadModel) {
        sendStatus('error', 'QVAC SDK not ready — cannot load model');
        return { success: false, error: 'QVAC SDK not available' };
      }

      // Unload previous model to free RAM first
      // NOTE: per docs, if a previous loadModel was cancelled mid-addon-load phase,
      // call unloadModel first to avoid leaking RAM from the orphan model.
      if (activeQvacModelId) {
        sendStatus('info', `Unloading previous model: ${activeQvacModelId}`);
        try { await sdk.unloadModel({ modelId: activeQvacModelId }); } catch (_) {}
        activeQvacModelId = null;
      }

      // ── P2P Delegated Inference ───────────────────────────────────────────────
      // Consumer path: loadModel({ modelSrc, delegate: { providerPublicKey, ... } })
      // The SDK routes all completion() calls on this modelId to the remote provider.
      if (mode === 'p2p') {
        if (!providerPublicKey) {
          return { success: false, error: 'providerPublicKey is required for P2P mode' };
        }
        sendStatus('info', `▸ Delegating to P2P provider: ${providerPublicKey.slice(0, 16)}...`);
        sendStatus('info', `Cold DHT bootstrap may take 15–45s on first connect...`);

        let loadLastPct = -1;
        const loadOp = sdk.loadModel({
          modelSrc,
          delegate: {
            providerPublicKey,
            // Generous timeout for first call — DHT bootstrap can take 15–45s
            timeout: 60_000,
            // Fall back to local if the provider is unreachable
            fallbackToLocal: true,
          },
          onProgress: (p) => {
            const pct = Math.round(p.percentage ?? 0);
            if (pct !== loadLastPct) {
              loadLastPct = pct;
              mainWindow?.webContents.send('model-download-progress', {
                modelSrc, percentage: pct,
                downloaded: p.downloaded ?? 0, total: p.total ?? 0,
              });
            }
          }
        });

        connectedProviderKey = providerPublicKey;
        const modelId = await loadOp;
        activeQvacModelId = modelId;
        sendStatus('success', `✅ Delegated model ready: ${modelId} → provider ${providerPublicKey.slice(0,12)}...`);
        return { success: true, modelId, mode: 'p2p', providerPublicKey };
      }

      // ── Local Inference ───────────────────────────────────────────────────────
      sendStatus('info', `Loading model weights locally: ${modelSrc}`);
      if (modelConfig && Object.keys(modelConfig).length > 0) {
        sendStatus('info', `Config: ${JSON.stringify(modelConfig)}`);
      }
      let loadLastPct = -1;

      const loadOp = sdk.loadModel({
        modelSrc,
        // 'llamacpp-completion' is the non-deprecated form of the 'llm' alias
        modelType: 'llamacpp-completion',
        ...(modelConfig && Object.keys(modelConfig).length > 0 ? { modelConfig } : {}),
        onProgress: (p) => {
          const pct = Math.round(p.percentage ?? 0);
          if (pct !== loadLastPct) {
            loadLastPct = pct;
            mainWindow?.webContents.send('model-download-progress', {
              modelSrc, percentage: pct,
              downloaded: p.downloaded ?? 0, total: p.total ?? 0,
              shardInfo: p.shardInfo ?? null,
            });
            if (pct % 20 === 0 || pct >= 100) {
              sendStatus('progress', `Model loading ${pct}%...`, { modelSrc, pct });
            }
          }
        }
      });

      const modelId = await loadOp;
      activeQvacModelId = modelId;
      sendStatus('success', `✅ Model ready for local inference! ID: ${modelId}`);
      return { success: true, modelId, mode: 'local' };

    } catch (e) {
      sendStatus('error', `Failed to load model: ${e.message}`);
      return { success: false, error: e.message };
    }
  });

  // ── Unload Model ──────────────────────────────────────────────────────────────
  // Docs: unloadModel({ modelId }) — takes object, not bare string
  ipcMain.handle('unload-model', async () => {
    try {
      if (activeQvacModelId && currentInferenceMode === 'local') {
        const sdk = await getSDK();
        if (sdk?.unloadModel) {
          sendStatus('info', `Unloading model: ${activeQvacModelId}`);
          await sdk.unloadModel({ modelId: activeQvacModelId });
          sendStatus('success', 'Model unloaded — RAM freed');
        }
      }
      activeQvacModelId = null;
      connectedProviderKey = null;
      currentInferenceMode = 'local';
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // ── Get Active Model ───────────────────────────────────────────────────────────
  ipcMain.handle('get-active-model', () => ({
    modelId: activeQvacModelId,
    mode: currentInferenceMode,
    providerKey: connectedProviderKey
  }));

  // ── P2P Provider: Start ────────────────────────────────────────────────────────
  // Per QVAC docs: startQVACProvider({ firewall? }) → { publicKey }
  // Binds DHT server on this machine's keypair; consumers connect by publicKey.
  // Optional firewall: { mode: 'allow' | 'deny', publicKeys: string[] }
  //
  // Set QVAC_HYPERSWARM_SEED env var before calling to get a deterministic identity.
  ipcMain.handle('p2p-start-provider', async (event, { seed, allowedConsumerPublicKey } = {}) => {
    const sdk = await getSDK();
    if (!sdk?.startQVACProvider) {
      sendStatus('error', 'QVAC SDK does not have startQVACProvider — check SDK version');
      return { success: false, error: 'startQVACProvider not available in SDK' };
    }

    try {
      // Optional: deterministic identity via seed
      if (seed) process.env['QVAC_HYPERSWARM_SEED'] = seed;

      sendStatus('info', '▸ Starting QVAC P2P provider service...');

      const response = await sdk.startQVACProvider({
        firewall: allowedConsumerPublicKey
          ? { mode: 'allow', publicKeys: [allowedConsumerPublicKey] }
          : undefined,
      });

      sendStatus('success', `✅ Provider started! publicKey: ${response.publicKey}`);
      sendStatus('info', `Consumers connect with: loadModel({ delegate: { providerPublicKey: "${response.publicKey}" } })`);

      // Push publicKey to renderer so it can be displayed and shared
      mainWindow?.webContents.send('provider-started', { publicKey: response.publicKey });

      return { success: true, publicKey: response.publicKey };
    } catch (e) {
      sendStatus('error', `Failed to start provider: ${e.message}`);
      return { success: false, error: e.message };
    }
  });

  // ── P2P Provider: Stop ─────────────────────────────────────────────────────────
  // Per docs: stopQVACProvider() — stop accepting delegated requests
  ipcMain.handle('p2p-stop-provider', async () => {
    const sdk = await getSDK();
    if (!sdk?.stopQVACProvider) {
      return { success: false, error: 'stopQVACProvider not available' };
    }
    try {
      await sdk.stopQVACProvider();
      sendStatus('success', 'P2P provider stopped.');
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // ── P2P Connect (Consumer path shortcut) ──────────────────────────────────────
  // Connects to a provider by loading a delegated model, then sets it as active.
  // This is called from the Marketplace UI "Use Node" button.
  ipcMain.handle('p2p-connect-provider', async (event, { providerPublicKey, modelSrc }) => {
    const sdk = await getSDK();
    if (!sdk?.loadModel) return { success: false, error: 'SDK not ready' };

    sendStatus('info', `▸ Connecting to provider: ${providerPublicKey.slice(0, 16)}...`);
    sendStatus('info', 'Cold DHT bootstrap on first connect can take 15–45s...');

    try {
      // Unload any existing model
      if (activeQvacModelId) {
        try { await sdk.unloadModel({ modelId: activeQvacModelId }); } catch (_) {}
        activeQvacModelId = null;
      }

      let loadLastPct = -1;
      const loadOp = sdk.loadModel({
        modelSrc: modelSrc || 'LLAMA_3_2_1B_INST_Q4_0',
        delegate: {
          providerPublicKey,
          timeout: 60_000,       // generous for cold DHT
          fallbackToLocal: true, // fall back if provider unreachable
        },
        onProgress: (p) => {
          const pct = Math.round(p.percentage ?? 0);
          if (pct !== loadLastPct) {
            loadLastPct = pct;
            mainWindow?.webContents.send('model-download-progress', {
              modelSrc, percentage: pct,
              downloaded: p.downloaded ?? 0, total: p.total ?? 0,
            });
          }
        }
      });

      const modelId = await loadOp;
      activeQvacModelId = modelId;
      connectedProviderKey = providerPublicKey;
      currentInferenceMode = 'p2p';

      sendStatus('success', `✅ Connected to provider! modelId: ${modelId}`);
      return { success: true, modelId, providerPublicKey };
    } catch (e) {
      sendStatus('error', `P2P connect failed: ${e.message}`);
      // Check if it was an x402 payment error
      if (e.message?.includes('402') || e.message?.includes('payment')) {
        return { success: false, error: 'Payment Required', x402Challenge: { amount: 0.5, token: 'BCH', providerPublicKey } };
      }
      return { success: false, error: e.message };
    }
  });

  // ── Marketplace & Node Listings ───────────────────────────────────────────────
  
  ipcMain.handle('marketplace-get-listings', () => {
    return Array.from(marketplaceListings.values());
  });

  ipcMain.handle('marketplace-add-listing', (event, listing) => {
    if (!listing || !listing.providerPublicKey) return { success: false, error: 'Invalid listing' };
    marketplaceListings.set(listing.providerPublicKey, listing);
    saveMarketplaceToDisk();
    return { success: true, listing };
  });

  ipcMain.handle('marketplace-remove-listing', (event, { publicKey }) => {
    marketplaceListings.delete(publicKey);
    saveMarketplaceToDisk();
    return { success: true };
  });

  ipcMain.handle('marketplace-get-my-listing', () => {
    try {
      const p = getMyListingPath();
      if (fs.existsSync(p)) {
        return JSON.parse(fs.readFileSync(p, 'utf8'));
      }
    } catch (e) {
      console.error('Error reading my listing', e);
    }
    return null;
  });

  ipcMain.handle('marketplace-save-my-listing', (event, listing) => {
    try {
      fs.writeFileSync(getMyListingPath(), JSON.stringify(listing, null, 2), 'utf8');
      return { success: true };
    } catch (e) {
      return { success: false, error: e.message };
    }
  });

  // ── P2P Utility ───────────────────────────────────────────────────────────────
  
  ipcMain.handle('p2p-ping-peer', async (event, { publicKey }) => {
    // In a real P2P system we would try to resolve the peer on DHT or send a lightweight ping.
    // Since DHT connect takes time, we'll simulate an instant ping here for the UI demo unless
    // a real P2P discovery method is provided by the SDK later.
    await new Promise(r => setTimeout(r, 1000));
    const online = Math.random() > 0.3; // simulate some offline nodes
    
    // Update our internal marketplace status
    const listing = marketplaceListings.get(publicKey);
    if (listing) {
      listing.status = online ? 'online' : 'offline';
    }
    
    return { online };
  });

  // ── Local Inference Server IPC ────────────────────────────────────────────────
  ipcMain.handle('local-server-status', () => localServer.getStatus());

  ipcMain.handle('local-server-start', async (event, config = {}) => {
    try {
      return await localServer.start(config);
    } catch (e) {
      sendStatus('error', `Local server failed to start: ${e.message}`);
      return { ...localServer.getStatus(), error: e.message };
    }
  });

  ipcMain.handle('local-server-stop', async () => await localServer.stop());

  ipcMain.handle('local-server-config', (event, config = {}) => localServer.updateConfig(config));

  ipcMain.handle('local-server-regen-key', () => localServer.regenerateApiKey());

  ipcMain.handle('local-server-tunnel-start', async () => {
    const r = await localServer.startTunnel();
    return { tunnelUrl: r.tunnelUrl ?? null, error: r.error };
  });

  ipcMain.handle('local-server-tunnel-stop', () => localServer.stopTunnel());

  // ── QVAC Chat (token streaming via IPC push) ───────────────────────────────────
  //
  // The renderer calls this and immediately subscribes to:
  //   'qvac-token'       → each content token as it arrives
  //   'qvac-thinking'    → thinking/reasoning tokens (Qwen3 models)
  //   'qvac-stream-done' → { stats, error } when stream ends
  //   'qvac-status'      → stage events (info/success/error/progress)
  //
  // This IPC handle returns the aggregated final result after streaming is done.
  ipcMain.handle('qvac-chat', async (event, { message, modality = 'text', history = [] }) => {
    const lowerMsg = message.toLowerCase();

    // ── Intent routing: swap keyword ──────────────────────────────────────────
    if (lowerMsg.includes('swap')) {
      return {
        thought: 'Intent detected: token swap. Routing via Intent MCP Server.',
        text: 'I will route this swap request via the Intent MCP Server. Please authorize the transaction signature in your wallet.',
        toolCall: { toolName: 'prepare_swap', args: { tokenIn: 'USDT', tokenOut: 'BCH', amountIn: 50 } }
      };
    }

    // ── No model loaded ────────────────────────────────────────────────────────
    if (!activeQvacModelId) {
      return {
        thought: 'No model active',
        text: '⚠️ No AI model is loaded. Please go to the **Models** page to download and load a model first.'
      };
    }

    const sdk = await getSDK();
    if (!sdk?.completion) {
      return {
        thought: 'SDK unavailable',
        text: '⚠️ QVAC SDK failed to initialize. Please restart the application.'
      };
    }

    // ── Build message history ─────────────────────────────────────────────────
    const systemPrompt = [
      'You are the Intents Protocol Agent — a powerful AI assistant for decentralized crypto and blockchain operations.',
      contextData ? `\n\n## Project Context:\n${contextData.slice(0, 3000)}` : '',
      '\n\nYou help users with token swaps, DeFi analysis, BCH/BSC/Solana operations, and smart contract interactions.'
    ].join('');

    const chatHistory = [
      { role: 'system', content: systemPrompt },
      ...history,
      { role: 'user', content: message }
    ];

    const modePrefix = currentInferenceMode === 'p2p'
      ? `[P2P via ${connectedProviderKey?.slice(0, 12) ?? 'swarm'}]`
      : '[Local QVAC]';

    sendStatus('info', `${modePrefix} Starting inference on model: ${activeQvacModelId}`);

    try {
      // ── Invoke completion() with streaming ────────────────────────────────
      // completion() returns a CompletionRun with .requestId available synchronously
      // Per docs: cancel({ requestId: run.requestId }) for targeted cancel
      const result = sdk.completion({
        modelId: activeQvacModelId,
        history: chatHistory,
        stream: true,
        captureThinking: true,           // surfaces <think> blocks as thinkingDelta events
        generationParams: {
          temp: 0.7,
          predict: 1024,
        }
      });

      // Store run for cancel-inference IPC — requestId is synchronously available
      activeInferenceRun.run = result;
      sendStatus('info', `Streaming tokens... requestId: ${result.requestId}`);
      // Notify renderer of the requestId so it can wire a stop button
      mainWindow?.webContents.send('inference-started', { requestId: result.requestId });

      // ── Stream events to renderer ─────────────────────────────────────────
      for await (const event of result.events) {
        switch (event.type) {
          case 'contentDelta':
            mainWindow?.webContents.send('qvac-token', event.text);
            break;
          case 'thinkingDelta':
            mainWindow?.webContents.send('qvac-thinking', event.text);
            break;
          case 'completionStats': {
            const tps = event.stats.tokensPerSecond?.toFixed(1) ?? '?';
            const device = event.stats.backendDevice ?? 'cpu';
            sendStatus('success', `Inference done — ${tps} tok/s on ${device.toUpperCase()}`, event.stats);
            break;
          }
          case 'completionDone':
            if (event.stopReason === 'error' && event.error) {
              sendStatus('error', `Completion error: ${event.error.message}`);
            }
            break;
          default:
            break;
        }
      }

      // ── Aggregate final result ────────────────────────────────────────────
      const final = await result.final;
      const fullText = final.contentText ?? '';
      const thinkingText = final.thinkingText ?? '';
      const stats = final.stats ?? null;

      mainWindow?.webContents.send('qvac-stream-done', { stats });

      return {
        thought: thinkingText || `${modePrefix} Inference complete.`,
        text: fullText,
        stats,
      };
    } catch (e) {
      sendStatus('error', `Inference error: ${e.message}`);
      mainWindow?.webContents.send('qvac-stream-done', { error: e.message });
      return {
        thought: 'Inference error',
        text: `❌ Inference failed: ${e.message}`
      };
    }
  });



  // ── App Lifecycle ─────────────────────────────────────────────────────────────
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('before-quit', () => {
  try { localServer.stop(); } catch { /* noop */ }
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
