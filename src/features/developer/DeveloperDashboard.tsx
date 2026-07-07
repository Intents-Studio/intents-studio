import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  TerminalSquare, Copy, Check, RefreshCw, Menu, Brain, Trash2, Plug,
  Boxes, Radio, ScrollText, Settings2, AlertTriangle, Cable, Plus,
  Download, Loader2, Search, X, Braces, Play,
} from 'lucide-react';
import {
  getLocalServerStatus, startLocalServer, stopLocalServer, updateLocalServerConfig,
  startServerTunnel, stopServerTunnel, regenerateServerApiKey, onLocalServerLog,
  getModelRegistryList, loadQvacModel, unloadQvacModel, onModelDownloadProgress,
  getSystemSpecs, testLocalEmbeddings,
  type LocalServerStatus, type ServerLogLine, type ModelRegistryEntry, type SystemSpecs,
} from '@/lib/qvac-client';
import { PreflightCard } from '@/components/PreflightCard';

type EpTab = 'openai' | 'anthropic' | 'native';

const ENDPOINTS: Record<EpTab, { verb: 'GET' | 'POST'; path: string; desc: string }[]> = {
  openai: [
    { verb: 'GET', path: '/v1/models', desc: 'list loaded & cached models' },
    { verb: 'POST', path: '/v1/chat/completions', desc: 'chat · SSE streaming' },
    { verb: 'POST', path: '/v1/completions', desc: 'legacy text completion' },
    { verb: 'POST', path: '/v1/embeddings', desc: 'requires embedding model' },
  ],
  anthropic: [
    { verb: 'POST', path: '/v1/messages', desc: 'Messages API · SSE streaming' },
    { verb: 'GET', path: '/v1/models', desc: 'shared model list' },
  ],
  native: [
    { verb: 'GET', path: '/api/v0/models', desc: 'QVAC extras · origin, addon, shards' },
    { verb: 'GET', path: '/health', desc: 'liveness & readiness' },
    { verb: 'GET', path: '/metrics', desc: 'Prometheus · tok/s, VRAM' },
  ],
};

const tools = (base: string, model: string) => [
  { name: 'Cursor', initials: 'C', grad: 'from-neutral-800 to-neutral-600', note: '⚠ needs HTTPS tunnel · Pro', tone: 'warn' as const, config: `OpenAI Base URL: <tunnel>/v1\nModel: ${model}` },
  { name: 'Antigravity', initials: 'A', grad: 'from-brand2-500 to-brand-500', note: '✓ MCP · qvac_generate', tone: 'ok' as const, config: `MCP server qvac_generate → ${base}` },
  { name: 'Continue', initials: 'Co', grad: 'from-emerald-600 to-sky-500', note: '✓ localhost · no tunnel', tone: 'ok' as const, config: `{"provider":"openai","apiBase":"${base}/v1","model":"${model}"}` },
  { name: 'Cline / Roo', initials: 'Cl', grad: 'from-indigo-500 to-cyan-400', note: '✓ OpenAI Compatible', tone: 'ok' as const, config: `Base URL: ${base}/v1\nModel: ${model}` },
  { name: 'Zed', initials: 'Z', grad: 'from-ink-800 to-ink-600', note: '✓ localhost', tone: 'ok' as const, config: `"openai":{"api_url":"${base}/v1"}` },
  { name: 'Claude Code', initials: 'CC', grad: 'from-amber-600 to-amber-800', note: '✓ ANTHROPIC_BASE_URL', tone: 'ok' as const, config: `export ANTHROPIC_BASE_URL="${base}"` },
];

const fmtTime = (ts: number) => new Date(ts).toLocaleTimeString([], { hour12: false });
const fmtGB = (b?: number) => (b ? `${(b / 1e9).toFixed(2)} GB` : '—');

export const DeveloperDashboard: React.FC = () => {
  const [status, setStatus] = useState<LocalServerStatus | null>(null);
  const [epTab, setEpTab] = useState<EpTab>('openai');
  const [log, setLog] = useState<ServerLogLine[]>([]);
  const [copied, setCopied] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tunnelBusy, setTunnelBusy] = useState(false);
  const copyT = useRef<number | undefined>(undefined);

  // Model picker
  const [pickerOpen, setPickerOpen] = useState(false);
  const [models, setModels] = useState<ModelRegistryEntry[]>([]);
  const [modelQuery, setModelQuery] = useState('');
  const [loadingModelId, setLoadingModelId] = useState<string | null>(null);
  const [loadPct, setLoadPct] = useState(0);
  const [systemSpecs, setSystemSpecs] = useState<SystemSpecs | null>(null);

  // Embeddings playground
  const [embedModel, setEmbedModel] = useState('');
  const [embedInput, setEmbedInput] = useState('');
  const [embedBusy, setEmbedBusy] = useState(false);
  const [embedResult, setEmbedResult] = useState<{ vectors: number[][]; usage?: { total_tokens: number } } | null>(null);
  const [embedError, setEmbedError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setStatus(await getLocalServerStatus());
  }, []);

  useEffect(() => {
    refresh().catch(console.error);
    getModelRegistryList().then(list => {
      setModels(list);
      const firstEmbedding = list.find(m => m.addon === 'embeddings');
      if (firstEmbedding) setEmbedModel(prev => prev || firstEmbedding.modelId);
    }).catch(console.error);
    getSystemSpecs().then(setSystemSpecs).catch(console.error);
    const unsubLog = onLocalServerLog((line) => setLog(prev => [...prev.slice(-80), line]));
    const unsubProg = onModelDownloadProgress((p) => setLoadPct(p.percentage));
    return () => { unsubLog(); unsubProg(); };
  }, [refresh]);

  const embeddingModels = models.filter(m => m.addon === 'embeddings');

  const runEmbeddingsTest = async () => {
    const lines = embedInput.split('\n').map(l => l.trim()).filter(Boolean);
    if (!embedModel || lines.length === 0) return;
    setEmbedBusy(true);
    setEmbedError(null);
    setEmbedResult(null);
    const res = await testLocalEmbeddings(embedModel, lines.length === 1 ? lines[0] : lines);
    if (res.ok && res.data) setEmbedResult({ vectors: res.data, usage: res.usage });
    else setEmbedError(res.error ?? 'Unknown error');
    setEmbedBusy(false);
  };

  const llmModels = models
    .filter(m =>
      m.addon === 'llm' &&
      !/mmproj/i.test(m.modelId) &&
      !m.modelId.endsWith('.tensors.txt') &&
      (m.expectedSize ?? 0) > 0 &&
      `${m.name ?? ''} ${m.modelId}`.toLowerCase().includes(modelQuery.toLowerCase()))
    .sort((a, b) => (a.expectedSize ?? 0) - (b.expectedSize ?? 0));

  const handleLoad = async (modelId: string) => {
    setLoadingModelId(modelId);
    setLoadPct(0);
    pushLog('info', `Loading model: ${modelId}`);
    try {
      const res: any = await loadQvacModel(modelId, 'local');
      if (res?.success !== false) {
        pushLog('ok', `Model ready: ${res?.modelId ?? modelId}`);
        setPickerOpen(false);
        await refresh();
      } else {
        pushLog('error', `Load failed: ${res?.error ?? 'unknown error'}`);
      }
    } catch (e: any) {
      pushLog('error', `Load failed: ${e?.message ?? e}`);
    } finally {
      setLoadingModelId(null);
      setLoadPct(0);
    }
  };

  const handleUnload = async () => {
    await unloadQvacModel();
    pushLog('info', 'Model unloaded — RAM freed');
    await refresh();
  };

  const pushLog = (level: ServerLogLine['level'], message: string, method?: string) =>
    setLog(prev => [...prev.slice(-80), { ts: Date.now(), level, message, method }]);

  const copy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(label);
    window.clearTimeout(copyT.current);
    copyT.current = window.setTimeout(() => setCopied(null), 1400);
  };

  const toggleServer = async () => {
    if (busy) return;
    setBusy(true);
    try {
      if (status?.running) {
        setStatus(await stopLocalServer());
        pushLog('info', 'Server stopped');
      } else {
        const s = await startLocalServer();
        setStatus(s);
        pushLog('ok', `Server started · ${s.url.replace(/^https?:\/\//, '')}`);
        pushLog('info', 'Just-in-time model loading active');
      }
    } finally {
      setBusy(false);
    }
  };

  const setConfig = async (patch: Parameters<typeof updateLocalServerConfig>[0]) => {
    setStatus(await updateLocalServerConfig(patch));
  };

  const toggleLan = async () => {
    const on = status?.config.host === '0.0.0.0';
    await setConfig({ host: on ? '127.0.0.1' : '0.0.0.0', requireApiKey: on ? status?.config.requireApiKey : true });
    pushLog('warn', on ? 'Bound to loopback only' : 'Exposed on local network — API key required');
  };

  const toggleTunnel = async () => {
    if (tunnelBusy) return;
    setTunnelBusy(true);
    try {
      if (status?.tunnelUrl) {
        await stopServerTunnel();
        pushLog('info', 'Tunnel stopped');
      } else {
        const { tunnelUrl } = await startServerTunnel();
        pushLog('ok', `Tunnel live · ${tunnelUrl}`);
      }
      await refresh();
    } finally {
      setTunnelBusy(false);
    }
  };

  const regenKey = async () => {
    await regenerateServerApiKey();
    await refresh();
    pushLog('info', 'API key regenerated');
  };

  if (!status) {
    return <div className="p-8 text-ink-400">Loading server status…</div>;
  }

  const running = status.running;
  const cfg = status.config;
  const lanOn = cfg.host === '0.0.0.0';
  const model = status.loadedModelId ?? 'no model loaded';
  const base = status.url;
  const toolList = tools(base, status.loadedModelId ?? 'LLAMA_3_2_1B_INST_Q4_0');

  const logTone: Record<ServerLogLine['level'], string> = {
    info: 'text-ink-400', ok: 'text-emerald-400', req: 'text-brand2-400',
    warn: 'text-amber-400', error: 'text-red-400',
  };

  return (
    <div className="h-full overflow-y-auto ip-surface">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 md:p-8">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-5">
          <div>
            <h1 className="text-[22px] font-bold tracking-tight flex items-center gap-2.5 text-white">
              <TerminalSquare className="text-brand-400" size={22} />
              Local Server
            </h1>
            <p className="text-ink-400 text-[13px] mt-1 max-w-[56ch]">
              Serve your loaded QVAC model to external tools — Cursor, Antigravity, Continue, Cline, Zed,
              Claude Code — over OpenAI- and Anthropic-compatible endpoints.
            </p>
          </div>
          <button className="ip-btn ip-btn-primary shrink-0" onClick={() => setPickerOpen(true)}>
            {loadingModelId ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />} Load model
          </button>
        </div>

        {/* Status strip */}
        <div className="flex items-center gap-4 flex-wrap p-4 rounded-[14px] border border-ink-700 bg-gradient-to-b from-ink-850 to-[#10141c]">
          <button
            onClick={toggleServer}
            disabled={busy}
            className="flex items-center gap-2.5 select-none disabled:opacity-60"
            role="switch"
            aria-checked={running}
          >
            <span className={`ip-switch ${running ? 'on' : ''}`} />
            <span className="font-semibold text-[13px]">
              Status: {running ? <span className="text-emerald-400">Running</span> : <span className="text-ink-500">Stopped</span>}
            </span>
          </button>

          <div className="ip-pill">
            <span className={`ip-live ${running ? '' : 'off'}`} />
            <span className="text-brand2-400">{base}</span>
          </div>
          <button className="ip-btn ip-btn-icon" title="Copy base URL" onClick={() => copy('url', `${base}/v1`)}>
            {copied === 'url' ? <Check size={14} className="text-emerald-400" /> : <Copy size={14} />}
          </button>
          <span className="ip-badge ip-badge-blue">Just-in-time loading</span>
          <span className="flex-1" />
          <button className="ip-btn ip-btn-ghost"><Menu size={14} /> server.json</button>
        </div>

        <div className="grid lg:grid-cols-[1fr_340px] gap-4 mt-4">
          {/* LEFT */}
          <div className="space-y-4">
            {/* Loaded model */}
            <div className="ip-card">
              <div className="ip-card-hd"><Brain size={16} /><span>Loaded model</span></div>
              <div className="ip-card-bd">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[11px] grid place-items-center text-brand-700 bg-brand-100 dark:text-[#d9c7ff] dark:bg-none dark:bg-gradient-to-br dark:from-brand-700/40 dark:to-brand2-500/25 shrink-0">
                    <Brain size={22} />
                  </div>
                  <div className="min-w-0">
                    <div className="font-bold ip-mono text-[13.5px] flex items-center gap-2 flex-wrap">
                      {model}
                      {status.loadedModelId && (
                        <span className={`ip-chip ${status.origin === 'p2p' ? 'ip-chip-p2p' : 'ip-chip-local'}`}>
                          ● {status.origin === 'p2p' ? 'P2P' : 'Local'}
                        </span>
                      )}
                    </div>
                    <div className="text-ink-500 text-xs mt-1 flex gap-3.5 flex-wrap ip-mono">
                      <span><b className="text-ink-400 font-semibold">engine</b> llama.cpp</span>
                      <span><b className="text-ink-400 font-semibold">ctx</b> 8192</span>
                      <span><b className="text-ink-400 font-semibold">backend</b> VULKAN</span>
                    </div>
                  </div>
                  <span className="flex-1" />
                  {status.loadedModelId
                    ? <button className="ip-btn ip-btn-danger" onClick={handleUnload}><Trash2 size={14} /> Unload</button>
                    : <button className="ip-btn ip-btn-ghost" onClick={() => setPickerOpen(true)}><Download size={14} /> Load a model</button>}
                </div>
                <div className="grid grid-cols-3 gap-2.5 mt-3.5">
                  {[
                    { l: 'Throughput', v: '42.6', s: 'tok/s' },
                    { l: 'Requests served', v: String(status.requestsServed), s: '' },
                    { l: 'Origin', v: status.origin === 'p2p' ? 'Delegated' : 'On-device', s: '' },
                  ].map(k => (
                    <div key={k.l} className="bg-ink-950/80 border border-ink-700/60 rounded-[10px] px-3 py-2.5">
                      <div className="text-[10.5px] uppercase tracking-wider text-ink-500">{k.l}</div>
                      <div className="ip-mono font-bold text-[16px] mt-0.5 ip-tnum text-white">
                        {k.v} {k.s && <span className="text-[11px] text-ink-400 font-medium">{k.s}</span>}
                      </div>
                    </div>
                  ))}
                </div>
                <PreflightCard
                  systemSpecs={systemSpecs}
                  modelSizeBytes={models.find(m => m.modelId === status.loadedModelId)?.expectedSize}
                  compact
                  className="mt-3"
                />
              </div>
            </div>

            {/* Endpoints */}
            <div className="ip-card">
              <div className="ip-card-hd"><Boxes size={16} /><span>Supported endpoints</span></div>
              <div className="ip-card-bd">
                <div className="inline-flex gap-1 bg-ink-950/80 border border-ink-700/60 rounded-[10px] p-1">
                  {(['openai', 'anthropic', 'native'] as EpTab[]).map(t => (
                    <button
                      key={t}
                      onClick={() => setEpTab(t)}
                      className={`px-3 py-1.5 rounded-[7px] text-xs font-semibold transition ${epTab === t ? 'bg-ink-800 text-white' : 'text-ink-400 hover:text-ink-100'}`}
                    >
                      {t === 'openai' ? 'OpenAI-compatible' : t === 'anthropic' ? 'Anthropic-compatible' : 'Native'}
                    </button>
                  ))}
                </div>
                <div className="mt-3.5 flex flex-col gap-0.5">
                  {ENDPOINTS[epTab].map(ep => (
                    <div key={ep.path} className="flex items-center gap-3 px-2.5 py-2 rounded-lg hover:bg-ink-950/70">
                      <span className={`ip-verb ${ep.verb === 'GET' ? 'ip-verb-get' : 'ip-verb-post'}`}>{ep.verb}</span>
                      <span className="ip-mono text-[12.5px]">{ep.path}</span>
                      <span className="text-ink-500 text-xs ml-auto text-right">{ep.desc}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Embeddings Playground */}
            <div className="ip-card">
              <div className="ip-card-hd"><Braces size={16} /><span>Embeddings Playground</span></div>
              <div className="ip-card-bd space-y-3">
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <select
                    value={embedModel}
                    onChange={e => setEmbedModel(e.target.value)}
                    className="ip-input px-3 py-2 text-[12.5px] bg-ink-950/60 border border-ink-700 rounded-lg text-ink-100 sm:max-w-[260px]"
                  >
                    {embeddingModels.length === 0 && <option value="">No embedding models downloaded</option>}
                    {embeddingModels.map(m => (
                      <option key={m.modelId} value={m.modelId}>{m.name || m.modelId}</option>
                    ))}
                  </select>
                  <button
                    onClick={runEmbeddingsTest}
                    disabled={embedBusy || !embedModel || !embedInput.trim()}
                    className="ip-btn ip-btn-primary disabled:opacity-40 sm:ml-auto"
                  >
                    {embedBusy ? <Loader2 size={14} className="animate-spin" /> : <Play size={14} />}
                    {embedBusy ? 'Embedding…' : 'Run'}
                  </button>
                </div>
                <textarea
                  value={embedInput}
                  onChange={e => setEmbedInput(e.target.value)}
                  placeholder={'One input per line, e.g.\nthe quick brown fox\nhello world'}
                  rows={3}
                  className="w-full ip-mono text-[12.5px] bg-ink-950/60 border border-ink-700 rounded-lg px-3 py-2.5 text-ink-100 placeholder:text-ink-600 outline-none focus:border-brand-500 resize-none"
                />
                {embedError && (
                  <div className="text-[12.5px] text-red-400 bg-red-500/[.07] border border-red-500/25 rounded-lg px-3 py-2">{embedError}</div>
                )}
                {embedResult && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] text-ink-500">
                      {embedResult.vectors.length} vector{embedResult.vectors.length === 1 ? '' : 's'} · {embedResult.vectors[0]?.length ?? 0} dims
                      {embedResult.usage && <> · {embedResult.usage.total_tokens} tokens</>}
                    </div>
                    {embedResult.vectors.map((v, i) => (
                      <div key={i} className="flex items-center gap-2 bg-ink-950/60 border border-ink-700/60 rounded-lg px-3 py-2">
                        <span className="ip-mono text-[11px] text-ink-500 shrink-0">[{i}]</span>
                        <span className="ip-mono text-[11px] text-ink-300 truncate">
                          [{v.slice(0, 6).map(n => n.toFixed(4)).join(', ')}{v.length > 6 ? ', …' : ''}]
                        </span>
                        <button
                          onClick={() => copy(`embed-${i}`, JSON.stringify(v))}
                          className="ip-btn ip-btn-icon !p-1.5 ml-auto shrink-0"
                        >
                          {copied === `embed-${i}` ? <Check size={12} /> : <Copy size={12} />}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Integrations */}
            <div className="ip-card">
              <div className="ip-card-hd"><Plug size={16} /><span>Connect your tools</span></div>
              <div className="ip-card-bd grid sm:grid-cols-2 gap-2.5">
                {toolList.map(t => (
                  <div key={t.name} className="flex items-center gap-3 p-3 rounded-[11px] bg-ink-950/80 border border-ink-700/60">
                    <div className={`w-[34px] h-[34px] rounded-[9px] grid place-items-center font-extrabold text-sm text-white bg-gradient-to-br ${t.grad} shrink-0`}>{t.initials}</div>
                    <div className="min-w-0 flex-1">
                      <div className="font-semibold text-[13px]">{t.name}</div>
                      <div className={`text-[11px] mt-0.5 ${t.tone === 'warn' ? 'text-amber-400' : 'text-emerald-400'}`}>{t.note}</div>
                    </div>
                    <button
                      onClick={() => copy(t.name, t.config)}
                      className="text-[11px] font-semibold px-2.5 py-1.5 rounded-[7px] bg-ink-850 border border-ink-700 text-ink-400 hover:text-white hover:border-ink-600 transition shrink-0"
                    >
                      {copied === t.name ? 'Copied ✓' : 'Copy config'}
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* RIGHT */}
          <div className="space-y-4">
            {/* Settings */}
            <div className="ip-card">
              <div className="ip-card-hd"><Settings2 size={16} /><span>Server settings</span></div>
              <div className="ip-card-bd">
                <div className="mb-3.5">
                  <label className="block text-[11px] uppercase tracking-wider text-ink-500 mb-1.5 font-semibold">Port</label>
                  <div className="ip-input">
                    <input
                      value={cfg.port}
                      onChange={e => setConfig({ port: parseInt(e.target.value || '0', 10) })}
                      inputMode="numeric"
                      spellCheck={false}
                    />
                    <button className="ip-btn ip-btn-icon border-0" onClick={() => copy('port', String(cfg.port))}><Copy size={14} /></button>
                  </div>
                </div>
                <div className="mb-3.5">
                  <label className="block text-[11px] uppercase tracking-wider text-ink-500 mb-1.5 font-semibold">API key</label>
                  <div className="ip-input">
                    <input value={cfg.apiKey} readOnly spellCheck={false} />
                    <button className="ip-btn ip-btn-icon border-0" title="Regenerate" onClick={regenKey}><RefreshCw size={14} /></button>
                    <button className="ip-btn ip-btn-icon border-0" onClick={() => copy('key', cfg.apiKey)}><Copy size={14} /></button>
                  </div>
                </div>

                {[
                  { label: 'Require API key', sub: 'enforced for P2P-delegated models', on: cfg.requireApiKey, onClick: () => setConfig({ requireApiKey: !cfg.requireApiKey }) },
                  { label: 'Serve on local network', sub: 'bind 0.0.0.0 · exposes to LAN', on: lanOn, onClick: toggleLan },
                  { label: 'CORS allowlist', sub: 'known IDE origins only', on: cfg.corsAllowlist, onClick: () => setConfig({ corsAllowlist: !cfg.corsAllowlist }) },
                ].map(row => (
                  <div key={row.label} className="flex items-center justify-between py-2.5 border-t border-ink-700/50">
                    <div className="text-[12.5px]">
                      {row.label}
                      <small className="block text-ink-500 text-[11px] mt-px">{row.sub}</small>
                    </div>
                    <button onClick={row.onClick} className={`ip-sw ${row.on ? 'on' : ''}`} role="switch" aria-checked={row.on} />
                  </div>
                ))}

                {lanOn && (
                  <div className="mt-2.5 text-[11.5px] text-amber-400 bg-amber-500/[.08] border border-amber-500/25 rounded-lg px-2.5 py-2 flex gap-1.5 items-start">
                    <AlertTriangle size={14} className="shrink-0 mt-px" />
                    <span>Reachable at <b>{base}</b> — anyone on your network can use this model. API key is required.</span>
                  </div>
                )}
              </div>
            </div>

            {/* Tunnel */}
            <div className="ip-card">
              <div className="ip-card-hd"><Radio size={16} /><span>Public tunnel</span></div>
              <div className="ip-card-bd flex flex-col gap-2.5">
                <div className="text-xs text-ink-400">Cursor can't reach localhost. Start a Cloudflare tunnel to get a public HTTPS URL.</div>
                <button className="ip-btn ip-btn-ghost self-start" onClick={toggleTunnel} disabled={tunnelBusy}>
                  <Cable size={14} /> {status.tunnelUrl ? 'Stop tunnel' : tunnelBusy ? 'Starting…' : 'Start tunnel'}
                </button>
                {status.tunnelUrl && (
                  <div className="ip-mono text-xs text-emerald-400 bg-ink-950/80 border border-dashed border-emerald-500/40 rounded-lg px-2.5 py-2 break-all">
                    {status.tunnelUrl}
                  </div>
                )}
              </div>
            </div>

            {/* Log */}
            <div className="ip-card bg-[#070a0f]">
              <div className="ip-card-hd"><ScrollText size={16} /><span>Developer log</span></div>
              <div className="ip-card-bd max-h-[230px] overflow-auto ip-mono text-[11.5px] leading-[1.7] flex flex-col gap-px">
                {log.length === 0 && <div className="text-ink-600">No requests yet — start the server and connect a tool.</div>}
                {log.map((l, i) => (
                  <div key={i} className="flex gap-2.5 whitespace-nowrap">
                    <span className="text-ink-600 shrink-0">{fmtTime(l.ts)}</span>
                    <span className={`shrink-0 font-bold uppercase ${logTone[l.level]}`}>{l.method ?? l.level}</span>
                    <span className="text-ink-200 whitespace-pre">{l.message}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Model picker */}
      {pickerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4"
          onClick={() => !loadingModelId && setPickerOpen(false)}
        >
          <div className="ip-card w-full max-w-lg max-h-[80vh] flex flex-col shadow-panel" onClick={e => e.stopPropagation()}>
            <div className="ip-card-hd justify-between">
              <span className="flex items-center gap-2"><Brain size={16} /> Load a model</span>
              <button className="ip-btn ip-btn-icon border-0" onClick={() => !loadingModelId && setPickerOpen(false)}><X size={14} /></button>
            </div>
            <div className="p-3 border-b border-ink-700/50">
              <div className="ip-input">
                <span className="pl-3 text-ink-500 flex items-center"><Search size={14} /></span>
                <input placeholder="Search LLMs…" value={modelQuery} onChange={e => setModelQuery(e.target.value)} spellCheck={false} autoFocus />
              </div>
              <p className="text-ink-600 text-[11px] mt-2">{llmModels.length} text models · sorted smallest first · downloads on first load</p>
            </div>
            <div className="overflow-y-auto p-2 flex flex-col gap-1">
              {llmModels.length === 0 && <div className="text-ink-500 text-sm p-6 text-center">No models match “{modelQuery}”.</div>}
              {llmModels.map(m => {
                const isLoading = loadingModelId === m.modelId;
                return (
                  <button
                    key={m.modelId}
                    disabled={!!loadingModelId}
                    onClick={() => handleLoad(m.modelId)}
                    className="flex items-center gap-3 p-3 rounded-[10px] text-left border border-transparent hover:bg-ink-850 hover:border-ink-700 disabled:opacity-50 disabled:cursor-not-allowed transition"
                  >
                    <div className="w-8 h-8 rounded-lg grid place-items-center bg-brand-100 text-brand-700 dark:bg-none dark:bg-gradient-to-br dark:from-brand-700/40 dark:to-brand2-500/25 dark:text-brand-300 shrink-0"><Brain size={15} /></div>
                    <div className="min-w-0 flex-1">
                      <div className="ip-mono text-[12.5px] truncate">{m.name || m.modelId}</div>
                      <div className="text-ink-500 text-[11px]">{fmtGB(m.expectedSize)} · {m.engine}</div>
                      {isLoading && (
                        <div className="mt-1.5 h-1.5 bg-ink-800 rounded-full overflow-hidden">
                          <div className="h-full bg-gradient-to-r from-brand-500 to-brand2-500 transition-all" style={{ width: `${loadPct}%` }} />
                        </div>
                      )}
                    </div>
                    {isLoading
                      ? <Loader2 size={16} className="animate-spin text-brand-400 shrink-0" />
                      : <Download size={15} className="text-ink-500 shrink-0" />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default DeveloperDashboard;
