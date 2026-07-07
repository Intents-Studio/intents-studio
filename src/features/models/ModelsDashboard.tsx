import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { Outlet, useNavigate, useMatch } from 'react-router-dom';
import {
  Brain, Download, HardDrive, Trash2, Pause,
  Loader2, CheckCircle2, StopCircle, Search,
} from 'lucide-react';
import {
  getSystemSpecs, loadQvacModel, unloadQvacModel, getActiveModel,
  downloadModel, pauseDownload, cancelDownload, onModelDownloadProgress,
  onDownloadRegistered, getModelRegistryList, getModelInfo,
} from '@/lib/qvac-client';
import type { SystemSpecs, ModelRegistryEntry } from '@/lib/qvac-client';
import { PreflightCard } from '@/components/PreflightCard';

interface DownloadProgress {
  percentage: number;
  downloaded: number;
  total: number;
  requestId?: string;
}

interface StatusEvent {
  ts: number;
  stage: string;
  message: string;
}

// Shared with ModelDetailPane via <Outlet context={...}> / useOutletContext().
export interface ModelsOutletContext {
  registryModels: ModelRegistryEntry[];
  activeModel: string | null;
  systemSpecs: SystemSpecs | null;
  ramGB: number;
  isLoading: string | null;
  downloadProgress: Record<string, DownloadProgress>;
  downloading: Set<string>;
  paused: Set<string>;
  downloadRequestIds: Record<string, string>;
  handleDownload: (model: ModelRegistryEntry) => Promise<void>;
  handlePause: (model: ModelRegistryEntry) => Promise<void>;
  handleCancelDiscard: (model: ModelRegistryEntry) => Promise<void>;
  handleLoadLocal: (modelId: string) => Promise<void>;
  handleUnload: () => Promise<void>;
}

// All 13 real addon categories from the QVAC registry schema — the previous 5-tab
// list silently hid nmt (translation, ~322 entries — the single largest category),
// ocr, vla, bci, parakeet, classification, and vad entirely.
const GROUPS: { id: string; label: string }[] = [
  { id: 'llm', label: 'LLM' },
  { id: 'embeddings', label: 'Embeddings' },
  { id: 'diffusion', label: 'Diffusion' },
  { id: 'tts', label: 'TTS' },
  { id: 'whisper', label: 'Whisper' },
  { id: 'nmt', label: 'Translation' },
  { id: 'parakeet', label: 'Parakeet ASR' },
  { id: 'ocr', label: 'OCR' },
  { id: 'vla', label: 'VLA' },
  { id: 'bci', label: 'BCI' },
  { id: 'classification', label: 'Classification' },
  { id: 'vad', label: 'VAD' },
  { id: 'other', label: 'Other' },
];

type SortKey = 'name' | 'size' | 'params';

// Cap how many models we eagerly hydrate real cache/load state for per category
// switch — getModelInfo is a local (non-network) RPC call, but firing 300+ of them
// at once for the largest categories isn't worth it before the user has searched.
const CACHE_HYDRATE_LIMIT = 60;

const fmtBytes = (b: number) => `${(b / 1e9).toFixed(2)} GB`;

export const ModelsDashboard: React.FC = () => {
  const [systemSpecs, setSystemSpecs] = useState<SystemSpecs | null>(null);
  const [activeModel, setActiveModel] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<string | null>(null);

  const [downloadProgress, setDownloadProgress] = useState<Record<string, DownloadProgress>>({});
  const [downloading, setDownloading] = useState<Set<string>>(new Set());
  const [paused, setPaused] = useState<Set<string>>(new Set());
  const [downloadRequestIds, setDownloadRequestIds] = useState<Record<string, string>>({});

  const [registryModels, setRegistryModels] = useState<ModelRegistryEntry[]>([]);
  const [modelGroup, setModelGroup] = useState<string>('llm');
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('name');
  const [statusLog, setStatusLog] = useState<StatusEvent[]>([]);
  // Real at-rest cache/load state, keyed by modelId — replaces the old session-only
  // "downloaded" Set that forgot everything on every app restart.
  const [cacheInfo, setCacheInfo] = useState<Record<string, { isCached: boolean; isLoaded: boolean }>>({});

  const navigate = useNavigate();
  const inDetail = !!useMatch('/models/:modelId');

  const addStatus = useCallback((stage: string, message: string) => {
    setStatusLog(prev => [{ ts: Date.now(), stage, message }, ...prev].slice(0, 50));
  }, []);

  // ── Init ──────────────────────────────────────────────────────────────────────
  useEffect(() => {
    getSystemSpecs().then(setSystemSpecs).catch(console.error);
    getModelRegistryList().then(setRegistryModels).catch(console.error);
    getActiveModel().then(r => setActiveModel(r?.modelId ?? null)).catch(console.error);

    if (window.electron?.ipcRenderer) {
      window.electron.ipcRenderer.on('qvac-status', (_e: any, ev: any) => {
        addStatus(ev.stage, ev.message);
      });
    }

    const unsubReg = onDownloadRegistered(({ modelSrc, requestId }) => {
      setDownloadRequestIds(prev => ({ ...prev, [modelSrc]: requestId }));
      addStatus('info', `⬇ Download started — requestId: ${requestId.slice(0, 16)}...`);
    });

    const unsubProg = onModelDownloadProgress((prog) => {
      setDownloadProgress(prev => ({
        ...prev,
        [prog.modelSrc]: { percentage: prog.percentage, downloaded: prog.downloaded, total: prog.total, requestId: prog.requestId }
      }));
      if (prog.percentage >= 100) {
        setTimeout(() => {
          setCacheInfo(prev => ({ ...prev, [prog.modelSrc]: { isCached: true, isLoaded: prev[prog.modelSrc]?.isLoaded ?? false } }));
          setDownloading(prev => { const n = new Set(prev); n.delete(prog.modelSrc); return n; });
          addStatus('success', `✅ Download complete: ${prog.modelSrc}`);
        }, 500);
      }
    });

    return () => {
      unsubReg();
      unsubProg();
      window.electron?.ipcRenderer?.removeAllListeners?.('qvac-status');
    };
  }, [addStatus]);

  // ── Real cache/load hydration (fixes the "forgets downloads on restart" bug) ──
  const categoryModels = useMemo(() => registryModels.filter(m => m.addon === modelGroup), [registryModels, modelGroup]);

  useEffect(() => {
    let cancelled = false;
    const toHydrate = categoryModels.slice(0, CACHE_HYDRATE_LIMIT);
    Promise.all(toHydrate.map(async (m) => {
      const info = await getModelInfo(m.name);
      return [m.modelId, info] as const;
    })).then(results => {
      if (cancelled) return;
      setCacheInfo(prev => {
        const next = { ...prev };
        for (const [modelId, info] of results) {
          if (info) next[modelId] = { isCached: info.isCached, isLoaded: info.isLoaded };
        }
        return next;
      });
    }).catch(console.error);
    return () => { cancelled = true; };
  }, [categoryModels]);

  // ── Handlers ─────────────────────────────────────────────────────────────────
  const handleDownload = async (model: ModelRegistryEntry) => {
    const isPausedNow = paused.has(model.modelId);
    addStatus('info', isPausedNow ? `▶ Resuming download: ${model.modelId}` : `⬇ Starting download: ${model.modelId}`);

    setDownloading(prev => new Set([...prev, model.modelId]));
    setPaused(prev => { const n = new Set(prev); n.delete(model.modelId); return n; });
    setDownloadProgress(prev => ({
      ...prev,
      [model.modelId]: { percentage: prev[model.modelId]?.percentage ?? 0, downloaded: 0, total: model.expectedSize }
    }));

    const result = await downloadModel(model.modelId, model.expectedSize);
    setDownloading(prev => { const n = new Set(prev); n.delete(model.modelId); return n; });

    if (result?.paused) {
      setPaused(prev => new Set([...prev, model.modelId]));
      addStatus('info', `⏸ Download paused: ${model.modelId}`);
    } else if (!result?.success && !result?.alreadyRunning) {
      addStatus('error', `Download error: ${result?.error}`);
    }
  };

  const handlePause = async (model: ModelRegistryEntry) => {
    addStatus('info', `⏸ Pausing download: ${model.modelId}...`);
    const rid = downloadRequestIds[model.modelId];
    const result = await pauseDownload(model.modelId, rid);
    setDownloading(prev => { const n = new Set(prev); n.delete(model.modelId); return n; });
    if (result?.success || result?.paused) {
      setPaused(prev => new Set([...prev, model.modelId]));
      addStatus('success', 'Download paused — partial file saved. Click Resume to continue.');
    } else {
      addStatus('error', `Pause failed: ${result?.error}`);
    }
  };

  const handleCancelDiscard = async (model: ModelRegistryEntry) => {
    addStatus('info', `🗑 Cancelling and discarding: ${model.modelId}...`);
    const rid = downloadRequestIds[model.modelId];
    const result = await cancelDownload(model.modelId, rid);
    setDownloading(prev => { const n = new Set(prev); n.delete(model.modelId); return n; });
    setPaused(prev => { const n = new Set(prev); n.delete(model.modelId); return n; });
    setDownloadProgress(prev => { const n = { ...prev }; delete n[model.modelId]; return n; });
    setDownloadRequestIds(prev => { const n = { ...prev }; delete n[model.modelId]; return n; });
    if (result?.success || result?.cancelled) {
      addStatus('success', 'Download cancelled — partial file deleted.');
    } else {
      addStatus('error', `Cancel failed: ${result?.error}`);
    }
  };

  const handleLoadLocal = async (modelId: string) => {
    setIsLoading(modelId);
    addStatus('info', `Loading model into memory: ${modelId}`);
    const result = await loadQvacModel(modelId, 'local');
    if (result?.success) {
      setActiveModel(result.modelId);
      setCacheInfo(prev => ({ ...prev, [modelId]: { isCached: true, isLoaded: true } }));
      addStatus('success', `✅ Model loaded and ready: ${result.modelId}`);
    } else {
      addStatus('error', `Load failed: ${result?.error}`);
    }
    setIsLoading(null);
  };

  const handleUnload = async () => {
    await unloadQvacModel();
    setActiveModel(null);
    addStatus('info', 'Model unloaded — RAM freed');
  };

  const ramGB = systemSpecs ? parseFloat(systemSpecs.totalMemoryGB) : 0;

  const stageColor = (stage: string) => ({
    success: 'text-emerald-400',
    error: 'text-red-400',
    warning: 'text-amber-400',
    progress: 'text-brand2-400',
    info: 'text-ink-500',
  }[stage] ?? 'text-ink-500');

  const visibleModels = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = q
      ? categoryModels.filter(m => m.name.toLowerCase().includes(q) || m.modelId.toLowerCase().includes(q))
      : categoryModels;
    const sorted = [...filtered].sort((a, b) => {
      if (sortKey === 'size') return a.expectedSize - b.expectedSize;
      if (sortKey === 'params') return (a.params ?? '').localeCompare(b.params ?? '');
      return a.name.localeCompare(b.name);
    });
    return sorted;
  }, [categoryModels, search, sortKey]);

  const outletContext: ModelsOutletContext = {
    registryModels, activeModel, systemSpecs, ramGB, isLoading,
    downloadProgress, downloading, paused, downloadRequestIds,
    handleDownload, handlePause, handleCancelDiscard, handleLoadLocal, handleUnload,
  };

  return (
    <div className="h-full flex flex-col ip-surface overflow-hidden">
      {/* Header + Hardware — full width, shared regardless of detail state */}
      <div className={`shrink-0 p-4 sm:p-6 pb-3 ${inDetail ? 'hidden lg:block' : ''}`}>
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3 text-ink-100">
            <Brain className="text-brand-500 shrink-0" size={28} />
            AI Models &amp; Swarm
          </h1>
          {activeModel && (
            <div className="flex items-center gap-2 bg-brand-100 border border-brand-300 dark:bg-brand-900/30 dark:border-brand-500/40 px-3 sm:px-4 py-2 rounded-xl text-sm max-w-full">
              <CheckCircle2 size={16} className="text-brand-700 dark:text-brand-400 shrink-0" />
              <span className="ip-mono text-brand-700 dark:text-brand-300 truncate max-w-[140px] sm:max-w-48">{activeModel}</span>
              <button onClick={handleUnload} className="ml-1 text-red-500 hover:text-red-400 shrink-0">
                <Trash2 size={14} />
              </button>
            </div>
          )}
        </div>

        {systemSpecs && (
          <div className="ip-card p-4 sm:p-5">
            <h2 className="text-base font-bold text-ink-300 mb-3 flex items-center gap-2">
              <HardDrive className="text-brand2-500" size={18} />
              Hardware
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5 sm:gap-3">
              {[
                { label: 'CPU Cores', value: `${systemSpecs.cpus}` },
                { label: 'Arch', value: systemSpecs.arch },
                { label: 'Total RAM', value: `${systemSpecs.totalMemoryGB} GB` },
                { label: 'Free RAM', value: `${systemSpecs.freeMemoryGB} GB` },
              ].map(s => (
                <div key={s.label} className="bg-ink-900/60 p-3 rounded-xl border border-ink-700/50 text-center">
                  <div className="text-xs text-ink-500 mb-1">{s.label}</div>
                  <div className="ip-mono font-bold text-ink-100 ip-tnum">{s.value}</div>
                </div>
              ))}
            </div>
            <PreflightCard systemSpecs={systemSpecs} modelSizeBytes={isLoading ? registryModels.find(m => m.modelId === isLoading)?.expectedSize : undefined} className="mt-3.5" />
          </div>
        )}
      </div>

      {/* Split: list (left) | detail (right, via Outlet) */}
      <div className="flex-1 min-h-0 flex overflow-hidden">
        <div className={`${inDetail ? 'hidden lg:flex' : 'flex'} flex-col w-full lg:w-[420px] xl:w-[460px] shrink-0 lg:border-r border-ink-700/50 overflow-y-auto`}>
          <div className="p-4 sm:p-6 pt-0 lg:pt-4 space-y-3">
            {/* Category tabs */}
            <div className="flex bg-ink-900/60 rounded-xl p-1 gap-1 w-max max-w-full overflow-x-auto">
              {GROUPS.map(g => {
                const count = registryModels.filter(m => m.addon === g.id).length;
                return (
                  <button
                    key={g.id}
                    onClick={() => setModelGroup(g.id)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${modelGroup === g.id ? 'bg-brand2-500 text-white' : 'text-ink-500 hover:text-ink-300'}`}
                  >
                    {g.label} <span className="opacity-70">({count})</span>
                  </button>
                );
              })}
            </div>

            {/* Search + sort */}
            <div className="flex gap-2">
              <div className="ip-input flex-1 px-3 py-2 bg-ink-950/60 border border-ink-700 rounded-lg">
                <Search size={14} className="text-ink-500 mr-2 shrink-0" />
                <input
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  placeholder={`Search ${categoryModels.length} models…`}
                  className="bg-transparent outline-none text-sm text-ink-100 placeholder:text-ink-600 w-full"
                />
              </div>
              <select
                value={sortKey}
                onChange={e => setSortKey(e.target.value as SortKey)}
                className="bg-ink-950/60 border border-ink-700 rounded-lg px-2.5 text-xs text-ink-300 focus:outline-none focus:border-brand-500"
              >
                <option value="name">Name</option>
                <option value="size">Size</option>
                <option value="params">Params</option>
              </select>
            </div>
          </div>

          {/* Model rows */}
          <div className="px-4 sm:px-6 space-y-2 pb-4">
            {visibleModels.map((model, idx) => {
              const isActive = activeModel === model.modelId;
              const dl = downloadProgress[model.modelId];
              const isDownloading = downloading.has(model.modelId);
              const isPausedNow = paused.has(model.modelId);
              const isCached = cacheInfo[model.modelId]?.isCached ?? false;
              const goToDetail = () => navigate(`/models/${encodeURIComponent(model.modelId)}`);

              return (
                <div
                  key={`${model.modelId}-${idx}`}
                  role="button"
                  tabIndex={0}
                  onClick={goToDetail}
                  onKeyDown={e => { if (e.key === 'Enter') goToDetail(); }}
                  className={`w-full text-left p-3 rounded-xl border transition-all cursor-pointer ${isActive ? 'bg-brand-100 border-brand-300 dark:bg-brand-900/20 dark:border-brand-500/50' : 'ip-card hover:border-ink-600'}`}
                >
                  <div className="flex items-start gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-semibold text-ink-200 text-sm truncate flex-1">{model.name}</h3>
                        {isActive && <span className="ip-chip ip-chip-p2p !normal-case !text-[10px] px-1.5 py-0.5 shrink-0">Active</span>}
                        {isCached && !isActive && <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />}
                        {isPausedNow && <Pause size={12} className="text-amber-500 shrink-0" />}
                      </div>
                      <div className="flex flex-wrap gap-1.5 mb-1.5">
                        {model.params && <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded bg-ink-900/70 border border-ink-700/60 text-ink-500">{model.params}</span>}
                        {model.quantization && <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded bg-ink-900/70 border border-ink-700/60 text-ink-500">{model.quantization}</span>}
                        <span className="text-[9.5px] font-bold uppercase px-1.5 py-0.5 rounded bg-ink-900/70 border border-ink-700/60 text-ink-500">{fmtBytes(model.expectedSize)}</span>
                      </div>
                      {(isDownloading || (dl && dl.percentage > 0 && dl.percentage < 100)) && (
                        <div className="w-full bg-ink-800 rounded-full h-1.5 overflow-hidden mt-1.5">
                          <div className="h-full rounded-full bg-gradient-to-r from-brand2-500 to-brand-500 transition-all duration-300" style={{ width: `${dl?.percentage ?? 0}%` }} />
                        </div>
                      )}
                    </div>

                    {/* Quick action — full controls (pause/resume/discard/config) live in the detail pane */}
                    {!isActive && !isDownloading && !isPausedNow && (
                      isCached ? (
                        <button
                          onClick={e => { e.stopPropagation(); handleLoadLocal(model.modelId); }}
                          disabled={isLoading !== null}
                          className="ip-btn ip-btn-primary !py-1.5 !px-2.5 !text-xs shrink-0 disabled:opacity-50"
                        >
                          {isLoading === model.modelId ? <Loader2 size={12} className="animate-spin" /> : <Brain size={12} />}
                        </button>
                      ) : (
                        <button
                          onClick={e => { e.stopPropagation(); handleDownload(model); }}
                          className="ip-btn ip-btn-ghost !py-1.5 !px-2.5 !text-xs shrink-0"
                        >
                          <Download size={12} />
                        </button>
                      )
                    )}
                  </div>
                </div>
              );
            })}
            {visibleModels.length === 0 && (
              <div className="text-center text-ink-500 py-12 text-sm">
                {search ? `No models match "${search}".` : `No models found for category "${modelGroup}".`}
              </div>
            )}
          </div>

          {/* Status Log */}
          {statusLog.length > 0 && (
            <div className="mx-4 sm:mx-6 mb-4 ip-card bg-ink-950/60 p-4">
              <h3 className="text-xs font-bold text-ink-500 uppercase mb-3 flex items-center gap-2">
                <StopCircle size={12} /> QVAC Event Log
              </h3>
              <div className="space-y-1 max-h-40 overflow-y-auto ip-mono text-xs">
                {statusLog.map((ev, i) => (
                  <div key={i} className="flex gap-2 text-xs">
                    <span className="text-ink-600 shrink-0">{new Date(ev.ts).toLocaleTimeString()}</span>
                    <span className={`shrink-0 uppercase font-bold ${stageColor(ev.stage)}`}>[{ev.stage}]</span>
                    <span className="text-ink-300 break-all">{ev.message}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className={`${inDetail ? 'flex' : 'hidden lg:flex'} flex-1 min-w-0 overflow-hidden`}>
          {inDetail ? (
            <Outlet context={outletContext} />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center text-center p-8 text-ink-600">
              <Brain size={32} className="mb-3 opacity-50" />
              <p className="text-sm">Select a model to see details, downloads, and load configuration.</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
