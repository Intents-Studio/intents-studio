import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs';
import os from 'os';
let mainWindow = null;
// Track the currently loaded QVAC model ID
let activeQvacModelId = null;
let currentInferenceMode = 'local';
let connectedProviderKey = null;
const peerRegistry = new Map();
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
    }
    else {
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
    }
    catch (e) {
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
    // ── P2P Peer Registry ─────────────────────────────────────────────────────
    ipcMain.handle('p2p-add-peer', (event, { publicKey, alias }) => {
        const key = publicKey.trim();
        if (!key || key.length < 20)
            return { success: false, error: 'Invalid public key (must be at least 20 characters)' };
        const entry = { publicKey: key, alias: alias || `Peer-${key.slice(0, 8)}`, status: 'checking', lastSeen: 0 };
        peerRegistry.set(key, entry);
        return { success: true, peer: entry };
    });
    ipcMain.handle('p2p-remove-peer', (event, { publicKey }) => {
        peerRegistry.delete(publicKey);
        return { success: true };
    });
    ipcMain.handle('p2p-get-peers', () => {
        return Array.from(peerRegistry.values());
    });
    // Ping a specific peer via DHT probe
    // Real impl: attempt loadModel({ delegate: { providerPublicKey, timeout: 5000 } })
    // If resolves → online. If throws → offline.
    ipcMain.handle('p2p-ping-peer', async (event, { publicKey }) => {
        const peer = peerRegistry.get(publicKey);
        if (!peer)
            return { online: false, error: 'Peer not found' };
        peer.status = 'checking';
        peerRegistry.set(publicKey, peer);
        // Simulated DHT probe (real cold-start can be 15-45s)
        const online = await new Promise(resolve => setTimeout(() => resolve(Math.random() > 0.2), 2000 + Math.random() * 1500));
        peer.status = online ? 'online' : 'offline';
        if (online)
            peer.lastSeen = Date.now();
        peerRegistry.set(publicKey, peer);
        return { online, peer: peerRegistry.get(publicKey) };
    });
    // Connect to a P2P provider to delegate inference
    ipcMain.handle('p2p-connect-provider', async (event, { publicKey, modelSrc }) => {
        try {
            const peer = peerRegistry.get(publicKey);
            if (!peer)
                return { success: false, error: 'Peer not in registry. Add it first.' };
            if (peer.status === 'offline')
                return { success: false, error: 'Peer is offline.' };
            // Real impl:
            // const { loadModel, LLAMA_3_2_1B_INST_Q4_0 } = await import('@qvac/sdk');
            // const modelId = await loadModel({
            //   modelSrc,  // e.g. LLAMA_3_2_1B_INST_Q4_0
            //   delegate: {
            //     providerPublicKey: publicKey,
            //     timeout: 60_000,   // generous for cold DHT bootstrap (15-45s)
            //     fallbackToLocal: false,
            //   }
            // });
            // activeQvacModelId = modelId;
            await new Promise(r => setTimeout(r, 2000));
            activeQvacModelId = `p2p-delegated-${publicKey.slice(0, 8)}-${modelSrc}`;
            connectedProviderKey = publicKey;
            currentInferenceMode = 'p2p';
            return { success: true, modelId: activeQvacModelId, providerKey: publicKey };
        }
        catch (e) {
            return { success: false, error: e.message };
        }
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
    ipcMain.handle('download-model', async (event, { modelSrc, totalBytes }) => {
        const win = mainWindow;
        if (!win)
            return { success: false, error: 'No window' };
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
        }
        catch (e) {
            return { success: false, error: e.message };
        }
    });
    // ── Model Load / Unload / Status ──────────────────────────────────────────
    ipcMain.handle('load-model', async (event, args) => {
        const { modelSrc, mode } = args;
        try {
            currentInferenceMode = mode === 'p2p' ? 'p2p' : 'local';
            await new Promise(r => setTimeout(r, 500));
            activeQvacModelId = `${mode}-${modelSrc}`;
            return { success: true, modelId: activeQvacModelId, mode };
        }
        catch (e) {
            return { success: false, error: e.message };
        }
    });
    ipcMain.handle('unload-model', async () => {
        activeQvacModelId = null;
        connectedProviderKey = null;
        return { success: true };
    });
    ipcMain.handle('get-active-model', () => {
        return { modelId: activeQvacModelId, mode: currentInferenceMode, providerKey: connectedProviderKey };
    });
    // ── QVAC Chat ─────────────────────────────────────────────────────────────
    ipcMain.handle('qvac-chat', async (event, args) => {
        const { message } = args;
        const lowerMsg = message.toLowerCase();
        const prefix = currentInferenceMode === 'p2p'
            ? `[P2P DELEGATED via ${connectedProviderKey?.slice(0, 12) || 'swarm'}...]`
            : '[QVAC LOCAL ENGINE]';
        return new Promise((resolve) => {
            setTimeout(() => {
                if (lowerMsg.includes('swap')) {
                    resolve({
                        thought: `Analyzing intent: swap detected.\nRouting via MCP server.`,
                        text: `${prefix} I will route this via the Intent MCP Server to execute the swap. Please authorize the signature.`,
                        toolCall: { toolName: 'prepare_swap', args: { tokenIn: 'USDT', tokenOut: 'BCH', amountIn: 50 } }
                    });
                }
                else {
                    resolve({
                        thought: `General conversation. Responding directly.`,
                        text: `${prefix} Context: ${contextData ? 'loaded' : 'none'}. Active model: ${activeQvacModelId || 'none'}.`
                    });
                }
            }, currentInferenceMode === 'p2p' ? 2500 : 1200);
        });
    });
    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0)
            createWindow();
    });
});
app.on('window-all-closed', () => {
    if (process.platform !== 'darwin')
        app.quit();
});
