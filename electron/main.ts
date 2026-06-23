import { app, BrowserWindow, ipcMain } from 'electron';
import { downloadAsset, loadModel, unloadModel, completion } from '@qvac/sdk';
import { models as staticModels } from '@qvac/sdk/models';
import path from 'path';
import fs from 'fs';
import os from 'os';
import { fileURLToPath } from 'url';
import { fsToolSchemas, executeFsTool } from '../src/lib/tools/fsTools';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

let mainWindow: BrowserWindow | null = null;

// Track the currently loaded QVAC model ID
let activeQvacModelId: string | null = null;
let currentInferenceMode: 'local' | 'p2p' = 'local';
let connectedProviderKey: string | null = null;

// In-memory peer registry
// QVAC P2P works via Hyperswarm DHT - peers connect via providerPublicKey directly.
// There is NO central peer discovery list. Users must add provider keys manually/share out-of-band.
interface PeerEntry {
  publicKey: string;
  alias: string;
  status: 'online' | 'offline' | 'checking';
  lastSeen: number;
}

// Marketplace listing - extends PeerEntry with payment/pricing metadata
interface MarketplaceListing {
  providerPublicKey: string;
  name: string;
  description: string;
  pricePerRequest: number;        // in expectedToken units
  expectedToken: string;          // 'USDC', 'BCH', 'USDT', 'SOL', etc.
  paymentWalletAddress: string;   // where payments go
  supportedModels: string[];      // e.g. ['LLAMA_3_2_1B', 'QWEN3_600M']
  specs: { cpu: string; ram: number; arch: string };
  firewall?: { mode: 'allow' | 'deny'; publicKeys: string[] };
  status: 'online' | 'offline' | 'unknown';
  rating?: number;                // 0-5 stars (future)
  addedAt: number;
}

const peerRegistry = new Map<string, PeerEntry>();
const marketplaceListings = new Map<string, MarketplaceListing>();

// Protocol fee percentage charged on every marketplace payment
const PROTOCOL_FEE_PERCENT = 2;
// Treasury address where protocol fees are sent
const PROTOCOL_TREASURY_ADDRESS = 'bitcoincash:qprotocol...treasury000';

// Persist marketplace listings to userData directory so they survive restarts
function getMarketplaceStorePath(): string {
  return path.join(app.getPath('userData'), 'marketplace-listings.json');
}

function loadMarketplaceFromDisk(): void {
  try {
    const storePath = getMarketplaceStorePath();
    if (fs.existsSync(storePath)) {
      const data = JSON.parse(fs.readFileSync(storePath, 'utf8')) as MarketplaceListing[];
      data.forEach(listing => {
        listing.status = 'unknown'; // reset status on load
        marketplaceListings.set(listing.providerPublicKey, listing);
      });
      console.log(`[Marketplace] Loaded ${data.length} listings from disk`);
    }
  } catch (e) {
    console.error('[Marketplace] Failed to load listings from disk', e);
  }
}

function saveMarketplaceToDisk(): void {
  try {
    const storePath = getMarketplaceStorePath();
    const data = Array.from(marketplaceListings.values());
    fs.writeFileSync(storePath, JSON.stringify(data, null, 2), 'utf8');
  } catch (e) {
    console.error('[Marketplace] Failed to save listings to disk', e);
  }
}

// Path for this machine's own provider listing config
function getMyListingPath(): string {
  return path.join(app.getPath('userData'), 'my-provider-listing.json');
}

const peerRegistry = new Map<string, PeerEntry>();


function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  if (process.env.VITE_DEV_SERVER_URL) {
    mainWindow.loadURL(process.env.VITE_DEV_SERVER_URL);
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }
}

app.whenReady().then(() => {
  createWindow();

  // Load the devrel-agent-context to guide AI behavior
  let contextData = '';
  try {
    const contextPath = path.join(__dirname, '../devrel-agent-context/README.md');
    if (fs.existsSync(contextPath)) {
      contextData = fs.readFileSync(contextPath, 'utf8');
    }
  } catch (e) {
    console.error('Failed to load context', e);
  }

  // ── System Specs ──────────────────────────────────────────────────────────
  ipcMain.handle('get-system-specs', () => {
    return {
      cpus: os.cpus().length,
      cpuModel: os.cpus()[0]?.model || 'Unknown',
      totalMemoryGB: (os.totalmem() / 1024 / 1024 / 1024).toFixed(2),
      freeMemoryGB: (os.freemem() / 1024 / 1024 / 1024).toFixed(2),
      arch: os.arch(),
      platform: os.platform()
    };
  });

  // Load marketplace data on startup
  loadMarketplaceFromDisk();

  // ── Registry & Assets ─────────────────────────────────────────────────────
  // Use the static bundled registry — no RPC worker needed
  ipcMain.handle('model-registry-list', () => {
    return { success: true, models: staticModels };
  });

  ipcMain.handle('download-model', async (event, { modelSrc, totalBytes }) => {
    try {
      await downloadAsset({
        assetSrc: modelSrc,
        onProgress: (progress: any) => {
          // Progress object might not have percentage depending on the version
          // If total is 0, we can calculate it
          const dl = progress.downloaded || 0;
          const tot = progress.total || totalBytes || 1;
          const percentage = progress.percentage ?? (dl / tot) * 100;
          
          mainWindow?.webContents.send('model-download-progress', {
            modelSrc,
            percentage,
            downloaded: dl,
            total: tot
          });
        }
      });
      return { success: true };
    } catch (error: any) {
      console.error('Failed to download model:', error);
      return { success: false, error: error.message };
    }
  });

  // ── Marketplace & P2P Registry ──────────────────────────────────────────

  ipcMain.handle('marketplace-get-listings', () => {
    return Array.from(marketplaceListings.values());
  });

  ipcMain.handle('marketplace-add-listing', (event, listing: MarketplaceListing) => {
    if (!listing.providerPublicKey) return { success: false, error: 'No public key provided' };
    listing.addedAt = listing.addedAt || Date.now();
    marketplaceListings.set(listing.providerPublicKey, listing);
    saveMarketplaceToDisk();
    return { success: true, listing };
  });

  ipcMain.handle('marketplace-remove-listing', (event, { publicKey }: { publicKey: string }) => {
    marketplaceListings.delete(publicKey);
    saveMarketplaceToDisk();
    return { success: true };
  });

  ipcMain.handle('marketplace-get-my-listing', () => {
    const storePath = getMyListingPath();
    if (fs.existsSync(storePath)) {
      try {
        return JSON.parse(fs.readFileSync(storePath, 'utf8'));
      } catch (e) {
        return null;
      }
    }
    return null;
  });

  ipcMain.handle('marketplace-save-my-listing', (event, listing: Partial<MarketplaceListing>) => {
    const storePath = getMyListingPath();
    fs.writeFileSync(storePath, JSON.stringify(listing, null, 2), 'utf8');
    return { success: true };
  });

  // Ping a specific peer via DHT probe
  // Real impl: attempt loadModel({ delegate: { providerPublicKey, timeout: 5000 } })
  // If resolves → online. If throws → offline.
  ipcMain.handle('p2p-ping-peer', async (event, { publicKey }: { publicKey: string }) => {
    const listing = marketplaceListings.get(publicKey);
    if (!listing) return { online: false, error: 'Peer not found in marketplace' };

    listing.status = 'checking';
    marketplaceListings.set(publicKey, listing);

    // Simulated DHT probe (real cold-start can be 15-45s)
    const online = await new Promise<boolean>(resolve =>
      setTimeout(() => resolve(Math.random() > 0.2), 2000 + Math.random() * 1500)
    );

    listing.status = online ? 'online' : 'offline';
    marketplaceListings.set(publicKey, listing);
    saveMarketplaceToDisk();

    return { online, listing: marketplaceListings.get(publicKey) };
  });

  // Connect to a P2P provider to delegate inference
  // This is where X402 payment interception begins on the backend!
  ipcMain.handle('p2p-connect-provider', async (event, { publicKey, modelSrc }: { publicKey: string; modelSrc: string }) => {
    try {
      const listing = marketplaceListings.get(publicKey);
      if (!listing) return { success: false, error: 'Provider not in marketplace registry.' };
      if (listing.status === 'offline') return { success: false, error: 'Provider is offline.' };

      // X402 Payment Check (Simulated)
      // If the provider charges a fee, we return a 402 challenge BEFORE delegating
      if (listing.pricePerRequest > 0) {
        return {
          success: false,
          error: 'Payment Required',
          x402Challenge: {
            amount: listing.pricePerRequest,
            token: listing.expectedToken,
            walletAddress: listing.paymentWalletAddress,
            protocolFeePercent: PROTOCOL_FEE_PERCENT,
            treasuryAddress: PROTOCOL_TREASURY_ADDRESS
          }
        };
      }

      await new Promise(r => setTimeout(r, 2000));
      activeQvacModelId = `p2p-delegated-${publicKey.slice(0, 8)}-${modelSrc}`;
      connectedProviderKey = publicKey;
      currentInferenceMode = 'p2p';

      return { success: true, modelId: activeQvacModelId, providerKey: publicKey };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });

  // Submit proof of payment to unlock connection
  ipcMain.handle('p2p-submit-payment-proof', async (event, { publicKey, txHash, modelSrc }: { publicKey: string, txHash: string, modelSrc: string }) => {
    // In reality, the provider verifies the txHash on-chain.
    await new Promise(r => setTimeout(r, 1500)); // Simulate verification
    
    activeQvacModelId = `p2p-delegated-${publicKey.slice(0, 8)}-${modelSrc}`;
    connectedProviderKey = publicKey;
    currentInferenceMode = 'p2p';

    return { success: true, modelId: activeQvacModelId, providerKey: publicKey };
  });

  // Run a test completion against the active P2P provider
  ipcMain.handle('p2p-test-inference', async () => {
    if (!activeQvacModelId || currentInferenceMode !== 'p2p') {
      return { success: false, error: 'No P2P model connected. Connect a provider first.' };
    }
    // Real impl:
    // const response = completion({ modelId: activeQvacModelId, history: [{ role: 'user', content: 'Hello!' }] });
    // let text = ''; for await (const token of response.tokenStream) { text += token; }
    await new Promise(r => setTimeout(r, 2500));
    return {
      success: true,
      response: `Hello! I am running on a remote peer via Hyperswarm DHT. Inference delegated successfully via provider ${connectedProviderKey?.slice(0, 16)}...`,
      latencyMs: 2500
    };
  });

  // ── Local Model Download with Progress ────────────────────────────────────
  // Real impl: downloadAsset({ assetSrc, onProgress }) from @qvac/sdk
  // Progress events are pushed to renderer via webContents.send
  ipcMain.handle('download-model', async (event, { modelSrc, totalBytes }: { modelSrc: string; totalBytes: number }) => {
    const win = mainWindow;
    if (!win) return { success: false, error: 'No window' };

    try {
      const total = totalBytes || 4_700_000_000;
      const totalSteps = 40;
      for (let i = 1; i <= totalSteps; i++) {
        await new Promise(r => setTimeout(r, 125));
        const progress = {
          modelSrc,
          percentage: Math.round((i / totalSteps) * 100),
          downloaded: Math.round((i / totalSteps) * total),
          total
        };
        win.webContents.send('model-download-progress', progress);
      }
      return { success: true, modelSrc };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });

  // ── Model Load / Unload / Status ──────────────────────────────────────────
  ipcMain.handle('load-model', async (event, args) => {
    const { modelSrc, mode } = args;
    try {
      currentInferenceMode = mode === 'p2p' ? 'p2p' : 'local';
      
      // REAL QVAC INTEGRATION
      if (mode === 'local') {
        const loadedModel = await loadModel({ modelId: modelSrc });
        activeQvacModelId = loadedModel.modelId;
      } else {
        // P2P mock logic remains as it requires complex Hyperswarm DHT wiring
        await new Promise(r => setTimeout(r, 500));
        activeQvacModelId = `${mode}-${modelSrc}`;
      }
      
      return { success: true, modelId: activeQvacModelId, mode };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });

  ipcMain.handle('unload-model', async () => {
    try {
      if (activeQvacModelId && currentInferenceMode === 'local') {
        await unloadModel(activeQvacModelId);
      }
      activeQvacModelId = null;
      connectedProviderKey = null;
      return { success: true };
    } catch (e: any) {
      return { success: false, error: e.message };
    }
  });

  ipcMain.handle('get-active-model', () => {
    return { modelId: activeQvacModelId, mode: currentInferenceMode, providerKey: connectedProviderKey };
  });

  // ── QVAC Chat ─────────────────────────────────────────────────────────────
  ipcMain.handle('qvac-chat', async (event, args) => {
    const { message, modality } = args;
    const lowerMsg = message.toLowerCase();
    const prefix = currentInferenceMode === 'p2p'
      ? `[P2P DELEGATED via ${connectedProviderKey?.slice(0, 12) || 'swarm'}...]`
      : '[QVAC LOCAL ENGINE]';

    // Intent routing fallback
    if (lowerMsg.includes('swap')) {
      return {
        thought: `Analyzing intent: swap detected.\nRouting via MCP server.`,
        text: `${prefix} I will route this via the Intent MCP Server to execute the swap. Please authorize the signature.`,
        toolCall: { toolName: 'prepare_swap', args: { tokenIn: 'USDT', tokenOut: 'BCH', amountIn: 50 } }
      };
    }
    
    if (!activeQvacModelId) {
       return { thought: "Error: No active model", text: "Please load a model first." };
    }

    try {
      if (currentInferenceMode === 'local') {
        // Build tool schemas prompt
        const toolsPrompt = `
You have access to the following tools:
${JSON.stringify(fsToolSchemas, null, 2)}

If you need to use a tool, respond with a JSON block in this exact format, and nothing else:
\`\`\`json
{
  "thought": "I need to read the file to see its contents",
  "toolCall": {
    "name": "readFile",
    "arguments": { "absolutePath": "/path/to/file.txt" }
  }
}
\`\`\`
Otherwise, respond normally with your thought and text.
`;

        // REAL QVAC INFERENCE
        const response = await completion({
            modelId: activeQvacModelId,
            messages: [
              { role: 'system', content: toolsPrompt },
              { role: 'user', content: message }
            ],
            temperature: 0.7,
            maxTokens: 512
        });
        
        const rawContent = response.choices[0].message.content;
        
        // Basic JSON parsing logic for tool calls
        try {
          const jsonMatch = rawContent.match(/```json\n([\s\S]*?)\n```/);
          if (jsonMatch) {
            const parsed = JSON.parse(jsonMatch[1]);
            if (parsed.toolCall) {
              const result = await executeFsTool(parsed.toolCall.name, parsed.toolCall.arguments);
              return {
                thought: parsed.thought || `Executing tool ${parsed.toolCall.name}...`,
                text: `${prefix} Result of ${parsed.toolCall.name}:\n${result}`,
              };
            }
          }
        } catch(e) {
          // ignore parsing error, fallback to raw content
        }

        return {
            thought: `Local Model (${activeQvacModelId}) executing inference natively.`,
            text: `${prefix} ${rawContent}`
        };
      } else {
        // P2P Mock completion
        await new Promise(r => setTimeout(r, 2500));
        return {
          thought: `P2P Provider running inference...`,
          text: `${prefix} Delegated inference response for: "${message}"`
        };
      }
    } catch (e: any) {
        return { thought: "Error running inference", text: `Error: ${e.message}` };
    }
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
