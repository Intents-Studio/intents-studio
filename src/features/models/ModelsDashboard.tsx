import React, { useEffect, useState, useCallback } from 'react';
import {
  Brain, Download, HardDrive, Trash2, Pause,
  X, Loader2, CheckCircle2, AlertTriangle, RefreshCw, StopCircle, Settings2
} from 'lucide-react';
import {
  getSystemSpecs, loadQvacModel, unloadQvacModel, getActiveModel,
  downloadModel, pauseDownload, cancelDownload, onModelDownloadProgress,
  onDownloadRegistered, getModelRegistryList
} from '@/lib/qvac-client';
import type { SystemSpecs, ModelRegistryEntry } from '@/lib/qvac-client';
import { PreflightCard } from '@/components/PreflightCard';
import { getModelConfig, saveModelConfig, MODEL_CONFIG_DEFAULTS } from '@/lib/modelConfigs';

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

const GROUPS = ['llm', 'embeddings', 'diffusion', 'tts', 'whisper'];

export const ModelsDashboard: React.FC = () => {
  const [systemSpecs, setSystemSpecs] = useState<SystemSpecs | null>(null);
  const [activeModel, setActiveModel] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<string | null>(null);

  // Download state per model
  const [downloadProgress, setDownloadProgress] = useState<Record<string, DownloadProgress>>({});
  const [downloading, setDownloading] = useState<Set<string>>(new Set());
  const [paused, setPaused] = useState<Set<string>>(new Set());
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());
  // requestId map: modelSrc → requestId (from download-registered event)
  const [downloadRequestIds, setDownloadRequestIds] = useState<Record<string, string>>({});

  const [registryModels, setRegistryModels] = useState<ModelRegistryEntry[]>([]);
  const [modelGroup, setModelGroup] = useState<string>('llm');
  const [statusLog, setStatusLog] = useState<StatusEvent[]>([]);
  const [configOpenId, setConfigOpenId] = useState<string | null>(null);
  const [configDraft, setConfigDraft] = useState<{ ctx_size: number; gpu_layers: number; device: 'gpu' | 'cpu' }>(MODEL_CONFIG_DEFAULTS);

  const addStatus = useCallback((stage: string, message: string) => {
    setStatusLog(prev => [{ ts: Date.now(), stage, message }, ...prev].slice(0, 50));
  }, []);

  // ── Init ──────────────────────────────────────────────────────────────────────
  useEffect(() => {
    getSystemSpecs().then(setSystemSpecs).catch(console.error);
    getModelRegistryList().then(setRegistryModels).catch(console.error);
    getActiveModel().then(r => {
      setActiveModel(r?.modelId ?? null);
    }).catch(console.error);

    // Subscribe to qvac-status events for the log panel
    if (window.electron?.ipcRenderer) {
      window.electron.ipcRenderer.on('qvac-status', (_e: any, ev: any) => {
        addStatus(ev.stage, ev.message);
      });
    }

    // Download-registered: fires immediately with requestId BEFORE first progress event
    // This is the canonical way to wire pause/cancel buttons per the QVAC docs
    const unsubReg = onDownloadRegistered(({ modelSrc, requestId }) => {
      setDownloadRequestIds(prev => ({ ...prev, [modelSrc]: requestId }));
      addStatus('info', `⬇ Download started — requestId: ${requestId.slice(0, 16)}...`);
    });

    // Download progress events
    const unsubProg = onModelDownloadProgress((prog) => {
      setDownloadProgress(prev => ({
        ...prev,
        [prog.modelSrc]: {
          percentage: prog.percentage,
          downloaded: prog.downloaded,
          total: prog.total,
          requestId: prog.requestId,
        }
      }));
      if (prog.percentage >= 100) {
        setTimeout(() => {
          setDownloaded(prev => new Set([...prev, prog.modelSrc]));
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

  // ── Handlers ─────────────────────────────────────────────────────────────────

  const handleDownload = async (model: ModelRegistryEntry) => {
    // If paused → this is a RESUME (SDK auto-detects partial file)
    const isPaused = paused.has(model.modelId);
    addStatus('info', isPaused ? `▶ Resuming download: ${model.modelId}` : `⬇ Starting download: ${model.modelId}`);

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
    const config = getModelConfig(modelId);
    const configNote = Object.keys(config).length > 0 ? ` (${JSON.stringify(config)})` : '';
    addStatus('info', `Loading model into memory: ${modelId}${configNote}`);
    const result = await loadQvacModel(modelId, 'local', config);
    if (result?.success) {
      setActiveModel(result.modelId);
      addStatus('success', `✅ Model loaded and ready: ${result.modelId}`);
    } else {
      addStatus('error', `Load failed: ${result?.error}`);
    }
    setIsLoading(null);
  };

  const toggleConfig = (modelId: string) => {
    if (configOpenId === modelId) {
      setConfigOpenId(null);
      return;
    }
    setConfigDraft({ ...MODEL_CONFIG_DEFAULTS, ...getModelConfig(modelId) });
    setConfigOpenId(modelId);
  };

  const updateModelConfig = (modelId: string, patch: Partial<typeof MODEL_CONFIG_DEFAULTS>) => {
    const next = { ...configDraft, ...patch };
    setConfigDraft(next);
    saveModelConfig(modelId, next);
  };

  const handleUnload = async () => {
    await unloadQvacModel();
    setActiveModel(null);
    addStatus('info', 'Model unloaded — RAM freed');
  };

  const ramGB = systemSpecs ? parseFloat(systemSpecs.totalMemoryGB) : 0;
  const fmtBytes = (b: number) => `${(b / 1e9).toFixed(2)} GB`;
  const fmtMB = (b: number) => `${(b / 1e6).toFixed(0)} MB`;

  const stageColor = (stage: string) => ({
    success: 'text-emerald-400',
    error: 'text-red-400',
    warning: 'text-amber-400',
    progress: 'text-brand2-400',
    info: 'text-ink-500',
  }[stage] ?? 'text-ink-500');

  return (
    <div className="h-full overflow-y-auto ip-surface">
      <div className="max-w-5xl mx-auto p-4 sm:p-6 md:p-8 space-y-5 md:space-y-6">

        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3 text-ink-100">
            <Brain className="text-brand-500 shrink-0" size={28} />
            AI Models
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

        {/* Hardware */}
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
            <PreflightCard
              systemSpecs={systemSpecs}
              modelSizeBytes={isLoading ? registryModels.find(m => m.modelId === isLoading)?.expectedSize : undefined}
              className="mt-3.5"
            />
          </div>
        )}

        {/* Model Group Tabs */}
        <div className="flex bg-ink-900/60 rounded-xl p-1 gap-1 w-max max-w-full overflow-x-auto">
          {GROUPS.map(type => (
            <button
              key={type}
              onClick={() => setModelGroup(type)}
              className={`px-3 sm:px-4 py-1.5 rounded-lg text-xs font-bold transition-colors uppercase whitespace-nowrap ${modelGroup === type ? 'bg-brand2-500 text-white' : 'text-ink-500 hover:text-ink-300'}`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Model List */}
        <div className="space-y-3 sm:space-y-4">
          {registryModels.filter(m => m.addon === modelGroup).map((model, idx) => {
            const requiredRamGB = model.expectedSize * 1.5 / 1e9;
            const isRecommended = ramGB >= requiredRamGB;
            const isActive = !!(activeModel && activeModel.includes(model.modelId));
            const dl = downloadProgress[model.modelId];
            const isDownloading = downloading.has(model.modelId);
            const isPaused = paused.has(model.modelId);
            const isDone = downloaded.has(model.modelId);

            return (
              <div key={`${model.modelId}-${idx}`}
                className={`p-4 sm:p-5 rounded-2xl border transition-all ${isActive ? 'bg-brand-100 border-brand-300 dark:bg-brand-900/20 dark:border-brand-500/50' : 'ip-card hover:border-ink-600'}`}>
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-3 sm:gap-4">
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-bold text-ink-200 truncate">{model.name}</h3>
                      {isActive && <span className="ip-chip ip-chip-p2p !normal-case !text-[11px] px-2 py-0.5">● Active</span>}
                      {isDone && !isActive && <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-500 border border-emerald-500/30">✓ Ready</span>}
                      {isPaused && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-500 border border-amber-500/30">⏸ Paused</span>}
                      {!isRecommended && !isActive && <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/10 text-amber-500 border border-amber-500/20 flex items-center gap-1"><AlertTriangle size={9} />Needs {requiredRamGB.toFixed(1)}GB</span>}
                    </div>
                    <p className="text-ink-500 ip-mono text-xs mb-2 truncate">{model.modelId}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-ink-500 ip-mono">
                      <span>Size: {fmtBytes(model.expectedSize)}</span>
                      <span>Engine: {model.engine}</span>
                    </div>

                    {/* Download Progress */}
                    {(isDownloading || (dl && dl.percentage > 0 && dl.percentage < 100) || isPaused) && (
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-ink-400 mb-1 gap-2">
                          <span className="truncate">
                            {isDownloading ? 'Downloading' : isPaused ? 'Paused at' : 'Progress'}{' '}
                            {dl ? `${fmtMB(dl.downloaded)} / ${fmtMB(dl.total || model.expectedSize)}` : ''}
                          </span>
                          <span className="font-bold shrink-0">{dl?.percentage ?? 0}%</span>
                        </div>
                        <div className="w-full bg-ink-800 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${isPaused ? 'bg-amber-500' : 'bg-gradient-to-r from-brand2-500 to-brand-500'}`}
                            style={{ width: `${dl?.percentage ?? 0}%` }}
                          />
                        </div>
                        {downloadRequestIds[model.modelId] && (
                          <p className="text-xs text-ink-600 ip-mono mt-1 truncate">
                            requestId: {downloadRequestIds[model.modelId].slice(0, 20)}…
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0 flex-wrap md:justify-end">
                    {isActive ? (
                      <button onClick={handleUnload} className="ip-btn ip-btn-danger">
                        <Trash2 size={14} /> Unload
                      </button>
                    ) : isDownloading ? (
                      <>
                        {/* PAUSE — cancel({ requestId }) preserves partial file */}
                        <button onClick={() => handlePause(model)}
                          className="ip-btn bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 border-amber-500/30">
                          <Pause size={14} /> Pause
                        </button>
                        {/* DISCARD — cancel({ requestId, clearCache:true }) */}
                        <button onClick={() => handleCancelDiscard(model)} className="ip-btn ip-btn-danger">
                          <X size={14} /> Discard
                        </button>
                      </>
                    ) : isPaused ? (
                      <>
                        {/* RESUME — re-call downloadAsset(), SDK detects partial file */}
                        <button onClick={() => handleDownload(model)}
                          className="ip-btn bg-brand2-500/15 text-brand2-500 hover:bg-brand2-500/25 border-brand2-500/30">
                          <RefreshCw size={14} /> Resume
                        </button>
                        <button onClick={() => handleCancelDiscard(model)} className="ip-btn ip-btn-danger">
                          <X size={14} /> Discard
                        </button>
                      </>
                    ) : (
                      <>
                        {!isDone && (
                          <button onClick={() => handleDownload(model)} className="ip-btn ip-btn-ghost">
                            <Download size={14} /> Download
                          </button>
                        )}
                        <button
                          onClick={() => toggleConfig(model.modelId)}
                          className={`ip-btn ip-btn-icon ${configOpenId === model.modelId ? 'border-brand-500 text-brand-400' : ''}`}
                          title="Load configuration"
                        >
                          <Settings2 size={14} />
                        </button>
                        <button onClick={() => handleLoadLocal(model.modelId)} disabled={isLoading !== null}
                          className={`ip-btn disabled:opacity-50 ${
                            isLoading === model.modelId
                              ? 'bg-brand-500/50 text-white border-transparent cursor-wait'
                              : 'ip-btn-primary'
                          }`}>
                          {isLoading === model.modelId
                            ? <><Loader2 size={14} className="animate-spin" /> Loading…</>
                            : <><Brain size={14} /> Load</>}
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Per-model load config — persisted, applied on next Load */}
                {configOpenId === model.modelId && (
                  <div className="mt-4 pt-4 border-t border-ink-700/50 grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-ink-500 mb-1.5 font-semibold">Context Size</label>
                      <input
                        type="number"
                        min={128}
                        step={128}
                        value={configDraft.ctx_size}
                        onChange={e => { const n = parseInt(e.target.value, 10); updateModelConfig(model.modelId, { ctx_size: Number.isNaN(n) ? MODEL_CONFIG_DEFAULTS.ctx_size : n }); }}
                        className="w-full bg-ink-950/60 border border-ink-700 rounded-lg px-3 py-2 text-sm text-ink-100 focus:outline-none focus:border-brand-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-ink-500 mb-1.5 font-semibold">GPU Layers</label>
                      <input
                        type="number"
                        min={0}
                        max={99}
                        value={configDraft.gpu_layers}
                        onChange={e => { const n = parseInt(e.target.value, 10); updateModelConfig(model.modelId, { gpu_layers: Number.isNaN(n) ? MODEL_CONFIG_DEFAULTS.gpu_layers : n }); }}
                        className="w-full bg-ink-950/60 border border-ink-700 rounded-lg px-3 py-2 text-sm text-ink-100 focus:outline-none focus:border-brand-500"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] uppercase tracking-wider text-ink-500 mb-1.5 font-semibold">Device</label>
                      <select
                        value={configDraft.device}
                        onChange={e => updateModelConfig(model.modelId, { device: e.target.value as 'gpu' | 'cpu' })}
                        className="w-full bg-ink-950/60 border border-ink-700 rounded-lg px-3 py-2 text-sm text-ink-100 focus:outline-none focus:border-brand-500"
                      >
                        <option value="gpu">GPU (Vulkan/Metal)</option>
                        <option value="cpu">CPU</option>
                      </select>
                    </div>
                    <p className="sm:col-span-3 text-[11px] text-ink-600">Saved per model — applies the next time you click Load.</p>
                  </div>
                )}
              </div>
            );
          })}

          {registryModels.filter(m => m.addon === modelGroup).length === 0 && (
            <div className="text-center text-ink-500 py-12">
              No models found for category "{modelGroup}".
            </div>
          )}
        </div>

        {/* Status Log */}
        {statusLog.length > 0 && (
          <div className="ip-card bg-ink-950/60 p-4">
            <h3 className="text-xs font-bold text-ink-500 uppercase mb-3 flex items-center gap-2">
              <StopCircle size={12} /> QVAC Event Log
            </h3>
            <div className="space-y-1 max-h-48 overflow-y-auto ip-mono text-xs">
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
    </div>
  );
};
