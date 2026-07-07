// ─────────────────────────────────────────────────────────────────────────────
// qvac serve — headless local inference daemon (Mode B)
//
// Runs the SAME OpenAI-/Anthropic-compatible HTTP surface as the Electron app's
// Developer tab (electron/local-server/server.js), but with no GUI: for servers,
// cloud boxes, and CI. See docs/architecture/LOCAL_MODEL_SERVER_MODE_B.md.
//
// Run directly with Node (no build step, no tsx/ts-node): Node 22.18+/23.6+/24
// strips basic TypeScript syntax natively. This file intentionally sticks to
// type annotations + interfaces only (no enums, decorators, or namespaces) so
// that keeps working.
//
//   node src/cli-serve.ts --model Qwen3-0.6B-Q4_0.gguf
//   node src/cli-serve.ts --host 0.0.0.0 --port 5230 --api-key my-secret-key
//
// Scope note: this is the B2 "minimum" milestone from the Mode B doc — one
// resident model, no --provider/--idle-ttl/--max-loaded/--daemon/config-file yet.
// ─────────────────────────────────────────────────────────────────────────────

import * as server from '../electron/local-server/server.js';

interface ServeArgs {
  model?: string;
  host: '127.0.0.1' | '0.0.0.0';
  port: number;
  apiKey?: string;
  logLevel: string;
}

const colors = {
  reset: '\x1b[0m', cyan: '\x1b[36m', green: '\x1b[32m',
  yellow: '\x1b[33m', red: '\x1b[31m', gray: '\x1b[90m', bold: '\x1b[1m',
};

function parseArgs(argv: string[]): ServeArgs {
  const flags: Record<string, string> = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith('--')) continue;
    const key = arg.slice(2);
    const next = argv[i + 1];
    if (next !== undefined && !next.startsWith('--')) { flags[key] = next; i++; }
    else flags[key] = 'true';
  }
  // server.js only understands loopback vs. all-interfaces (no arbitrary bind IPs) —
  // anything else would otherwise be silently ignored deep inside updateConfig().
  let host: '127.0.0.1' | '0.0.0.0' = '127.0.0.1';
  if (flags.host === '0.0.0.0') host = '0.0.0.0';
  else if (flags.host && flags.host !== '127.0.0.1') {
    console.warn(`[qvac serve] --host ${flags.host} is not supported (only 127.0.0.1 or 0.0.0.0) — defaulting to 127.0.0.1.`);
  }

  return {
    model: flags.model,
    host,
    port: flags.port ? parseInt(flags.port, 10) : 5230,
    apiKey: flags['api-key'],
    logLevel: flags.log ?? 'info',
  };
}

const args = parseArgs(process.argv.slice(2));

// ── Direct-SDK engine ─────────────────────────────────────────────────────────
// Mirrors the engine shape electron/main.js binds for the in-app server, but
// talks to @qvac/sdk directly instead of routing through Electron's IPC/renderer
// state. Single resident model for now — concurrent multi-model residency and
// LRU eviction are the Mode B "B3" milestone, not built yet.
let activeModelId: string | null = null;
let sdkModule: typeof import('@qvac/sdk') | null = null;
let registry: any[] = [];

async function getSdk() {
  if (sdkModule) return sdkModule;
  sdkModule = await import('@qvac/sdk');
  try {
    const models = await import('@qvac/sdk/models');
    registry = Array.isArray(models.models) ? models.models : [];
  } catch {
    registry = [];
  }
  return sdkModule;
}

async function loadModel(modelSrc: string): Promise<string> {
  const sdk = await getSdk();
  if (activeModelId) {
    console.log(`${colors.gray}[qvac serve] Unloading previous model: ${activeModelId}${colors.reset}`);
    try { await sdk.unloadModel({ modelId: activeModelId }); } catch { /* best effort */ }
    activeModelId = null;
  }
  console.log(`${colors.yellow}[qvac serve] Loading model: ${modelSrc}...${colors.reset}`);
  const modelId = await sdk.loadModel({ modelSrc, modelType: 'llamacpp-completion' });
  activeModelId = modelId;
  console.log(`${colors.green}[qvac serve] Model ready: ${modelId}${colors.reset}`);
  return modelId;
}

const engine = {
  getSdk,
  getActiveModelId: () => activeModelId,
  getMode: () => 'local' as const,
  getModels: () => registry,
  loadModel,
  log: (line: { level: string; message: string; method?: string }) => {
    if (args.logLevel === 'silent') return;
    const tag = line.method ?? line.level.toUpperCase();
    console.log(`${colors.gray}[${tag}]${colors.reset} ${line.message}`);
  },
};

// ── Boot ──────────────────────────────────────────────────────────────────────
async function main() {
  console.log(`${colors.cyan}${colors.bold}=== qvac serve (headless local inference daemon) ===${colors.reset}`);

  server.init(engine);

  // Warm the SDK + registry now regardless of --model, so /v1/models has data
  // immediately instead of only after the first completion/embed call touches it.
  console.log(`${colors.gray}[qvac serve] Initializing QVAC runtime...${colors.reset}`);
  await getSdk();
  console.log(`${colors.gray}[qvac serve] Registry loaded: ${registry.length} models.${colors.reset}`);

  if (args.model) {
    await loadModel(args.model);
  } else {
    console.log(`${colors.yellow}[qvac serve] No --model given — waiting for a request naming one (JIT load).${colors.reset}`);
  }

  const status = await server.start({
    host: args.host,
    port: args.port,
    ...(args.apiKey ? { apiKey: args.apiKey } : {}),
  });

  console.log('');
  console.log(`${colors.green}${colors.bold}✅ Reachable at ${status.url}${colors.reset}`);
  console.log(`${colors.gray}   API key: ${status.config.apiKey}${colors.reset}`);
  if (args.host === '0.0.0.0') {
    console.log(`${colors.yellow}   Bound to all interfaces — API key is required for every request.${colors.reset}`);
  }
  console.log(`${colors.gray}   Endpoints: GET /v1/models · POST /v1/chat/completions · POST /v1/messages · POST /v1/embeddings${colors.reset}`);
  console.log(`\n${colors.gray}Press Ctrl+C to stop.${colors.reset}\n`);
}

let shuttingDown = false;
async function shutdown(signal: string) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${colors.gray}[qvac serve] Received ${signal} — shutting down...${colors.reset}`);
  try {
    if (activeModelId && sdkModule?.unloadModel) {
      await sdkModule.unloadModel({ modelId: activeModelId });
    }
  } catch { /* best effort */ }
  await server.stop();
  process.exit(0);
}
process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

main().catch((e) => {
  console.error(`${colors.red}[qvac serve] Fatal error: ${e.message}${colors.reset}`);
  process.exit(1);
});
