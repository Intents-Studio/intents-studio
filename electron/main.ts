import { app, BrowserWindow, ipcMain } from 'electron';
import path from 'path';
import fs from 'fs';

let mainWindow: BrowserWindow | null = null;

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
    // mainWindow.webContents.openDevTools();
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

  ipcMain.handle('qvac-chat', async (event, args) => {
    const { message, modelType } = args;
    const lowerMsg = message.toLowerCase();
    
    // Simulate Local QVAC Engine reasoning, enriched by the context
    return new Promise((resolve) => {
      setTimeout(() => {
        if (lowerMsg.includes('swap')) {
          resolve({
            text: `[${modelType.toUpperCase()} QVAC ENGINE] Based on the context loaded from devrel-agent-context, I will route this via the Intent MCP Server to execute the swap. Please authorize the signature.`,
            toolCall: {
              toolName: 'prepare_swap',
              args: { tokenIn: 'USDT', tokenOut: 'BCH', amountIn: 50 }
            }
          });
        } else {
          resolve({
            text: `[${modelType.toUpperCase()} QVAC ENGINE] I am your local intent agent. Context loaded: ${contextData ? 'Yes' : 'No'}. I can securely process your intents offline.`
          });
        }
      }, 1000);
    });
  });

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});
