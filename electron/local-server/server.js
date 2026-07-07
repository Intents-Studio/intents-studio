// ─────────────────────────────────────────────────────────────────────────────
// Intents Protocol — Local Inference Server (Mode A)
//
// Exposes the loaded QVAC model over OpenAI-/Anthropic-compatible HTTP so external
// tools (Cursor, Antigravity, Continue, Cline, Zed, Claude Code) can consume it.
// Runs inside the Electron main process and shares the app's active model + the
// same sdk.completion() streaming loop used by the chat UI.
//
// Design: docs/architecture/LOCAL_MODEL_SERVER.md
//
// Engine is injected via init() so this module has no QVAC/Electron imports and is
// unit-testable with a fake engine.
// ─────────────────────────────────────────────────────────────────────────────

import http from 'node:http';
import os from 'node:os';
import crypto from 'node:crypto';
import { spawn } from 'node:child_process';

/**
 * engine shape (injected by main.js):
 *   getSdk():            Promise<sdk>            — resolves the QVAC SDK
 *   getActiveModelId():  string | null          — currently loaded model id
 *   getMode():           'local' | 'p2p'        — inference origin
 *   getModels():         Array<RegistryItem>    — static registry (for /v1/models)
 *   loadModel(modelSrc): Promise<string>        — JIT load (optional)
 *   log(line):           void                   — { ts, level, method?, message }
 */
let engine = null;

let server = null;
let tunnelProc = null;
let tunnelUrl = null;
let requestsServed = 0;

const config = {
  port: 5230,
  host: '127.0.0.1',
  apiKey: genKey(),
  requireApiKey: true,
  corsAllowlist: true,
};

// Serialize inference — a single QVAC runtime must not run concurrent completions.
let inferenceChain = Promise.resolve();
function withInferenceLock(fn) {
  const p = inferenceChain.then(fn, fn);
  inferenceChain = p.then(() => {}, () => {});
  return p;
}

function genKey() {
  return 'qvac-sk-' + crypto.randomBytes(12).toString('hex');
}

function log(level, message, method) {
  const line = { ts: Date.now(), level, message, method };
  try { engine?.log?.(line); } catch { /* noop */ }
  const tag = method || level.toUpperCase();
  console.log(`[LocalServer ${tag}] ${message}`);
}

// ── Public API ────────────────────────────────────────────────────────────────
export function init(_engine) {
  engine = _engine;
}

export function getStatus() {
  const host = config.host === '0.0.0.0' ? lanAddress() : '127.0.0.1';
  const modelId = engine?.getActiveModelId?.() ?? null;
  return {
    running: !!server,
    url: `http://${host}:${config.port}`,
    config: { ...config },
    tunnelUrl,
    requestsServed,
    loadedModelId: modelId,
    origin: modelId ? (engine?.getMode?.() ?? 'local') : null,
  };
}

export function updateConfig(patch = {}) {
  if (typeof patch.port === 'number' && patch.port > 0) config.port = patch.port;
  if (patch.host === '127.0.0.1' || patch.host === '0.0.0.0') config.host = patch.host;
  if (typeof patch.requireApiKey === 'boolean') config.requireApiKey = patch.requireApiKey;
  if (typeof patch.corsAllowlist === 'boolean') config.corsAllowlist = patch.corsAllowlist;
  if (typeof patch.apiKey === 'string' && patch.apiKey) config.apiKey = patch.apiKey;
  // Exposing on the network forces auth on.
  if (config.host === '0.0.0.0') config.requireApiKey = true;
  return getStatus();
}

export function regenerateApiKey() {
  config.apiKey = genKey();
  return { apiKey: config.apiKey };
}

export function start(overrides = {}) {
  updateConfig(overrides);
  return new Promise((resolve, reject) => {
    if (server) return resolve(getStatus());
    const srv = http.createServer(handleRequest);
    srv.on('error', (err) => {
      log('error', `Failed to bind ${config.host}:${config.port} — ${err.message}`);
      server = null;
      reject(err);
    });
    srv.listen(config.port, config.host, () => {
      server = srv;
      log('ok', `Server started · ${config.host}:${config.port}`);
      log('info', 'Just-in-time model loading active');
      resolve(getStatus());
    });
  });
}

export function stop() {
  return new Promise((resolve) => {
    stopTunnel();
    if (!server) return resolve(getStatus());
    server.close(() => {
      server = null;
      log('info', 'Server stopped');
      resolve(getStatus());
    });
  });
}

// ── Tunnel (Cloudflare) ─────────────────────────────────────────────────────────
export function startTunnel() {
  return new Promise((resolve) => {
    if (tunnelUrl) return resolve({ tunnelUrl });
    // Public tunnel is untrusted — force auth on.
    config.requireApiKey = true;
    let settled = false;
    try {
      tunnelProc = spawn('cloudflared', ['tunnel', '--url', `http://127.0.0.1:${config.port}`]);
    } catch (e) {
      return resolve({ tunnelUrl: null, error: `cloudflared not available: ${e.message}` });
    }
    const onData = (buf) => {
      const m = String(buf).match(/https:\/\/[a-z0-9-]+\.trycloudflare\.com/i);
      if (m && !settled) {
        settled = true;
        tunnelUrl = `${m[0]}/v1`;
        log('ok', `Tunnel live · ${tunnelUrl}`);
        resolve({ tunnelUrl });
      }
    };
    tunnelProc.stdout?.on('data', onData);
    tunnelProc.stderr?.on('data', onData);
    tunnelProc.on('error', (e) => {
      if (!settled) { settled = true; resolve({ tunnelUrl: null, error: `cloudflared not found: ${e.message}` }); }
    });
    tunnelProc.on('exit', () => { tunnelUrl = null; tunnelProc = null; });
    setTimeout(() => { if (!settled) { settled = true; resolve({ tunnelUrl: null, error: 'Tunnel start timed out' }); } }, 15000);
  });
}

export function stopTunnel() {
  if (tunnelProc) { try { tunnelProc.kill(); } catch { /* noop */ } tunnelProc = null; }
  tunnelUrl = null;
  return { success: true };
}

// ── HTTP plumbing ────────────────────────────────────────────────────────────
function lanAddress() {
  // Best-effort LAN IPv4 for display when host = 0.0.0.0
  try {
    for (const iface of Object.values(os.networkInterfaces())) {
      for (const a of iface || []) {
        if (a.family === 'IPv4' && !a.internal) return a.address;
      }
    }
  } catch { /* noop */ }
  return '0.0.0.0';
}

function setCors(req, res) {
  const origin = req.headers.origin;
  const allow = !config.corsAllowlist || !origin || /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
    ? (origin || '*') : origin; // permissive for local dev tools
  res.setHeader('Access-Control-Allow-Origin', allow || '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type, x-api-key, anthropic-version');
}

function authed(req) {
  if (!config.requireApiKey) return true;
  const bearer = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const xkey = req.headers['x-api-key'];
  return bearer === config.apiKey || xkey === config.apiKey;
}

function sendJson(res, code, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(code, { 'Content-Type': 'application/json' });
  res.end(body);
}

function sendError(res, code, message, type = 'invalid_request_error') {
  sendJson(res, code, { error: { message, type, code } });
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => { data += c; if (data.length > 8e6) reject(new Error('body too large')); });
    req.on('end', () => { try { resolve(data ? JSON.parse(data) : {}); } catch (e) { reject(e); } });
    req.on('error', reject);
  });
}

async function handleRequest(req, res) {
  setCors(req, res);
  if (req.method === 'OPTIONS') { res.writeHead(204); return res.end(); }

  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const path = url.pathname;

  // Public health probe (no auth)
  if (path === '/health' || path === '/v1/health') {
    return sendJson(res, 200, { status: 'ok', running: true, model: engine?.getActiveModelId?.() ?? null });
  }

  if (path === '/v1/models' || path === '/api/v0/models') {
    return handleModels(res, path === '/api/v0/models');
  }

  // Everything below requires auth (when enabled)
  if (!authed(req)) return sendError(res, 401, 'Invalid API key', 'authentication_error');

  try {
    if (req.method === 'POST' && (path === '/v1/chat/completions' || path === '/v1/completions')) {
      const body = await readBody(req);
      return handleChatCompletions(req, res, body, path === '/v1/completions');
    }
    if (req.method === 'POST' && path === '/v1/messages') {
      const body = await readBody(req);
      return handleAnthropicMessages(req, res, body);
    }
    if (req.method === 'POST' && path === '/v1/embeddings') {
      const body = await readBody(req);
      return handleEmbeddings(req, res, body);
    }
  } catch (e) {
    return sendError(res, 400, `Bad request: ${e.message}`);
  }

  return sendError(res, 404, `Unknown route: ${req.method} ${path}`, 'not_found');
}

// ── /v1/models ──────────────────────────────────────────────────────────────
// The QVAC registry contains ~600 assets across every modality (translation, TTS,
// diffusion, whisper, …). External coding tools only want text models, so the
// OpenAI list is filtered to LLM + embedding models (minus auxiliary projector
// files). The native /api/v0/models view returns everything.
function includeInOpenAiList(m, id) {
  const addon = m?.addon;
  if (addon !== 'llm' && addon !== 'embeddings') return false;
  if (typeof id !== 'string') return false;
  if (/mmproj/i.test(id)) return false;        // multimodal projector (mmproj- prefix OR *.mmproj-*), not a loadable chat model
  if (id.endsWith('.tensors.txt')) return false; // tensor manifest sidecar, not a model
  return true;
}

function handleModels(res, native) {
  const active = engine?.getActiveModelId?.() ?? null;
  const registry = engine?.getModels?.() ?? [];
  const ids = new Set();
  const data = [];

  if (active) {
    ids.add(active);
    data.push(modelEntry(active, active, native));
  }
  for (const m of registry) {
    const id = m.modelId || m.id;
    if (!id || ids.has(id)) continue;
    if (!native && !includeInOpenAiList(m, id)) continue;
    ids.add(id);
    data.push(modelEntry(id, active, native, m));
  }
  sendJson(res, 200, { object: 'list', data });
}

function modelEntry(id, active, native, meta) {
  const base = { id, object: 'model', created: 0, owned_by: 'qvac' };
  if (native) {
    base.state = id === active ? 'loaded' : 'not-loaded';
    base.origin = id === active ? (engine?.getMode?.() ?? 'local') : 'local';
    if (meta) { base.engine = meta.engine; base.addon = meta.addon; base.size = meta.expectedSize; }
  }
  return base;
}

// ── Model resolution ────────────────────────────────────────────────────────
async function resolveModel(requested) {
  const active = engine?.getActiveModelId?.() ?? null;
  if (active) return active;                          // serve whatever is loaded
  // Nothing loaded → attempt JIT load if the SDK/engine supports it
  if (requested && engine?.loadModel) {
    log('info', `JIT loading model: ${requested}`);
    const id = await engine.loadModel(requested);
    return id;
  }
  throw new Error('No model loaded. Load a model in the Models tab first.');
}

function toHistory(messages = [], system) {
  const h = [];
  if (system) h.push({ role: 'system', content: system });
  for (const m of messages) {
    // Anthropic content can be an array of blocks
    const content = Array.isArray(m.content)
      ? m.content.map((b) => (typeof b === 'string' ? b : b.text || '')).join('')
      : m.content;
    h.push({ role: m.role, content });
  }
  return h;
}

// Maps OpenAI/Anthropic-shaped request fields onto QVAC's generationParams names.
// QVAC has no completion-time stop-sequence param (only at load time), so `stop`
// is intentionally not forwarded here.
function buildGenerationParams(body) {
  const p = {
    temp: body.temperature ?? 0.7,
    predict: body.max_tokens ?? body.max_completion_tokens ?? 1024,
  };
  if (typeof body.top_p === 'number') p.top_p = body.top_p;
  if (typeof body.top_k === 'number') p.top_k = body.top_k;
  if (typeof body.seed === 'number') p.seed = body.seed;
  if (typeof body.frequency_penalty === 'number') p.frequency_penalty = body.frequency_penalty;
  if (typeof body.presence_penalty === 'number') p.presence_penalty = body.presence_penalty;
  if (typeof body.repeat_penalty === 'number') p.repeat_penalty = body.repeat_penalty;
  return p;
}

async function startCompletion(modelId, history, body) {
  const sdk = await engine.getSdk();
  if (!sdk?.completion) throw new Error('QVAC SDK completion() unavailable');
  const params = {
    modelId,
    history,
    stream: true,
    captureThinking: true,
    generationParams: buildGenerationParams(body),
  };
  // response_format is OpenAI's structured-output field; QVAC's completion() accepts
  // the identical shape ({type:"text"|"json_object"|"json_schema", json_schema}) as
  // its own `responseFormat`, so this is a direct pass-through, no translation.
  if (body.response_format) params.responseFormat = body.response_format;
  return sdk.completion(params);
}

// ── /v1/chat/completions  &  /v1/completions ────────────────────────────────
async function handleChatCompletions(req, res, body, legacy) {
  requestsServed++;
  const client = clientLabel(req);
  const stream = !!body.stream;
  const created = Math.floor(Date.now() / 1000);
  const id = 'chatcmpl-' + crypto.randomBytes(12).toString('hex');

  let modelId;
  const messages = legacy
    ? [{ role: 'user', content: body.prompt ?? '' }]
    : (body.messages || []);
  const system = messages.find((m) => m.role === 'system')?.content;
  const convo = messages.filter((m) => m.role !== 'system');

  try {
    modelId = await resolveModel(body.model);
  } catch (e) {
    log('warn', `/v1/${legacy ? 'completions' : 'chat/completions'} ${client} · ${e.message}`, 'POST');
    return sendError(res, 400, e.message, 'model_not_found');
  }

  log('req', `/v1/${legacy ? 'completions' : 'chat/completions'} ${client} → ${modelId}`, 'POST');
  const history = toHistory(convo, system);

  await withInferenceLock(async () => {
    if (stream) {
      res.writeHead(200, {
        'Content-Type': 'text/event-stream',
        'Cache-Control': 'no-cache',
        Connection: 'keep-alive',
      });
      const sseChunk = (delta, finish = null) => {
        const chunk = {
          id, object: legacy ? 'text_completion' : 'chat.completion.chunk', created, model: modelId,
          choices: [legacy
            ? { text: delta.content || '', index: 0, finish_reason: finish }
            : { index: 0, delta, finish_reason: finish }],
        };
        res.write(`data: ${JSON.stringify(chunk)}\n\n`);
      };
      try {
        const run = await startCompletion(modelId, history, body);
        sseChunk(legacy ? { content: '' } : { role: 'assistant' });
        for await (const ev of run.events) {
          if (ev.type === 'contentDelta') sseChunk({ content: ev.text });
          else if (ev.type === 'thinkingDelta') sseChunk({ reasoning_content: ev.text });
        }
        const final = await run.final;
        logDone(client, final?.stats);
        sseChunk({}, 'stop');
        res.write('data: [DONE]\n\n');
        res.end();
      } catch (e) {
        log('error', `Inference error: ${e.message}`);
        res.write(`data: ${JSON.stringify({ error: { message: e.message } })}\n\n`);
        res.end();
      }
    } else {
      try {
        const run = await startCompletion(modelId, history, body);
        // drain events so the run completes
        for await (const _ of run.events) { /* consume */ }
        const final = await run.final;
        logDone(client, final?.stats);
        const text = final?.contentText ?? '';
        const usage = usageFrom(final?.stats, history, text);
        if (legacy) {
          sendJson(res, 200, {
            id, object: 'text_completion', created, model: modelId,
            choices: [{ text, index: 0, finish_reason: 'stop' }], usage,
          });
        } else {
          sendJson(res, 200, {
            id, object: 'chat.completion', created, model: modelId,
            choices: [{ index: 0, message: { role: 'assistant', content: text }, finish_reason: 'stop' }], usage,
          });
        }
      } catch (e) {
        log('error', `Inference error: ${e.message}`);
        sendError(res, 500, e.message, 'inference_error');
      }
    }
  });
}

// ── /v1/messages (Anthropic) ─────────────────────────────────────────────────
async function handleAnthropicMessages(req, res, body) {
  requestsServed++;
  const client = clientLabel(req);
  const stream = !!body.stream;
  const id = 'msg_' + crypto.randomBytes(12).toString('hex');

  let modelId;
  try {
    modelId = await resolveModel(body.model);
  } catch (e) {
    return sendError(res, 400, e.message, 'not_found_error');
  }

  log('req', `/v1/messages ${client} → ${modelId}`, 'POST');
  const history = toHistory(body.messages || [], typeof body.system === 'string' ? body.system : undefined);

  await withInferenceLock(async () => {
    if (stream) {
      res.writeHead(200, { 'Content-Type': 'text/event-stream', 'Cache-Control': 'no-cache', Connection: 'keep-alive' });
      const send = (event, data) => res.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
      try {
        send('message_start', { type: 'message_start', message: { id, type: 'message', role: 'assistant', model: modelId, content: [], stop_reason: null, usage: { input_tokens: 0, output_tokens: 0 } } });
        send('content_block_start', { type: 'content_block_start', index: 0, content_block: { type: 'text', text: '' } });
        const run = await startCompletion(modelId, history, body);
        for await (const ev of run.events) {
          if (ev.type === 'contentDelta') send('content_block_delta', { type: 'content_block_delta', index: 0, delta: { type: 'text_delta', text: ev.text } });
        }
        const final = await run.final;
        logDone(client, final?.stats);
        send('content_block_stop', { type: 'content_block_stop', index: 0 });
        send('message_delta', { type: 'message_delta', delta: { stop_reason: 'end_turn' }, usage: { output_tokens: final?.stats?.tokensGenerated ?? 0 } });
        send('message_stop', { type: 'message_stop' });
        res.end();
      } catch (e) {
        log('error', `Inference error: ${e.message}`);
        send('error', { type: 'error', error: { type: 'api_error', message: e.message } });
        res.end();
      }
    } else {
      try {
        const run = await startCompletion(modelId, history, body);
        for await (const _ of run.events) { /* consume */ }
        const final = await run.final;
        logDone(client, final?.stats);
        const text = final?.contentText ?? '';
        sendJson(res, 200, {
          id, type: 'message', role: 'assistant', model: modelId,
          content: [{ type: 'text', text }],
          stop_reason: 'end_turn', stop_sequence: null,
          usage: { input_tokens: approxTokens(history), output_tokens: approxTokens([{ content: text }]) },
        });
      } catch (e) {
        log('error', `Inference error: ${e.message}`);
        sendError(res, 500, e.message, 'api_error');
      }
    }
  });
}

// ── /v1/embeddings ────────────────────────────────────────────────────────────
// Embedding models are loaded independently of the chat model — this cache holds
// them by modelSrc so repeated calls don't reload, and (critically) so embedding
// a text never evicts or disturbs whatever chat model is currently active.
const embeddingModelCache = new Map(); // modelSrc -> resident modelId

async function resolveEmbeddingModel(sdk, modelSrc) {
  if (embeddingModelCache.has(modelSrc)) return embeddingModelCache.get(modelSrc);
  log('info', `Loading embedding model: ${modelSrc}`);
  const modelId = await sdk.loadModel({ modelSrc, modelType: 'llamacpp-embedding' });
  embeddingModelCache.set(modelSrc, modelId);
  return modelId;
}

async function handleEmbeddings(req, res, body) {
  requestsServed++;
  const client = clientLabel(req);
  const input = body.input;
  if (input === undefined || input === null) {
    return sendError(res, 400, 'input is required', 'invalid_request_error');
  }
  const texts = Array.isArray(input) ? input : [input];
  if (texts.length === 0 || texts.some((t) => typeof t !== 'string')) {
    return sendError(res, 400, 'input must be a string or array of strings (token-array input is not supported)', 'invalid_request_error');
  }
  if (!body.model) {
    return sendError(res, 400, 'model is required for embeddings', 'invalid_request_error');
  }

  try {
    const sdk = await engine.getSdk();
    if (!sdk?.embed) return sendError(res, 500, 'QVAC SDK embed() unavailable', 'server_error');
    const modelId = await resolveEmbeddingModel(sdk, body.model);
    log('req', `/v1/embeddings ${client} → ${modelId} (${texts.length} input${texts.length === 1 ? '' : 's'})`, 'POST');

    const result = await withInferenceLock(() => sdk.embed({ modelId, text: texts.length === 1 ? texts[0] : texts }));
    // Single-text calls return a flat number[]; multi-text calls return number[][] — normalize to the latter.
    const vectors = Array.isArray(result.embedding[0]) ? result.embedding : [result.embedding];
    const tokens = approxTokens(texts.map((t) => ({ content: t })));

    log('ok', `embeddings · ${vectors.length} vector${vectors.length === 1 ? '' : 's'} · ${client}`);
    sendJson(res, 200, {
      object: 'list',
      data: vectors.map((embedding, index) => ({ object: 'embedding', embedding, index })),
      model: modelId,
      usage: { prompt_tokens: tokens, total_tokens: tokens },
    });
  } catch (e) {
    log('error', `Embeddings error: ${e.message}`);
    sendError(res, 500, e.message, 'embedding_error');
  }
}

// ── helpers ──────────────────────────────────────────────────────────────────
function clientLabel(req) {
  const ua = (req.headers['user-agent'] || '').toLowerCase();
  if (ua.includes('cursor')) return 'cursor';
  if (ua.includes('continue')) return 'continue';
  if (ua.includes('claude')) return 'claude-code';
  if (ua.includes('cline')) return 'cline';
  return req.headers['x-title'] || 'client';
}

function approxTokens(msgs) {
  const chars = msgs.reduce((n, m) => n + (typeof m.content === 'string' ? m.content.length : 0), 0);
  return Math.max(1, Math.round(chars / 4));
}

function usageFrom(stats, history, text) {
  const prompt = approxTokens(history);
  const completion = stats?.tokensGenerated ?? approxTokens([{ content: text }]);
  return { prompt_tokens: prompt, completion_tokens: completion, total_tokens: prompt + completion };
}

function logDone(client, stats) {
  const tps = stats?.tokensPerSecond ? `${stats.tokensPerSecond.toFixed(1)} tok/s` : 'done';
  const dev = stats?.backendDevice ? ` · ${String(stats.backendDevice).toLowerCase()}` : '';
  const origin = engine?.getMode?.() ?? 'local';
  log('ok', `stream · ${tps}${dev} · ${origin} · ${client}`);
}
