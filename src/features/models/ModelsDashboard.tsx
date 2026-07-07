import React, { useEffect, useState, useCallback } from 'react';
import {
  Brain, Download, HardDrive, Trash2, Pause,
  X, Loader2, CheckCircle2, AlertTriangle, RefreshCw, StopCircle
} from 'lucide-react';
import {
  getSystemSpecs, loadQvacModel, unloadQvacModel, getActiveModel,
  downloadModel, pauseDownload, cancelDownload, onModelDownloadProgress,
  onDownloadRegistered, getModelRegistryList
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

export const ModelsDashboard: React.FC = () => {
  const [systemSpecs, setSystemSpecs] = useState<SystemSpecs | null>(null);
  const [activeModel, setActiveModel] = useState<string | null>(null);
  const [inferenceMode, setInferenceMode] = useState<'local' | 'p2p'>('local');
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

  const addStatus = useCallback((stage: string, message: string) => {
    setStatusLog(prev => [{ ts: Date.now(), stage, message }, ...prev].slice(0, 50));
  }, []);

  // ── Init ──────────────────────────────────────────────────────────────────────
  useEffect(() => {
    getSystemSpecs().then(setSystemSpecs).catch(console.error);
    getModelRegistryList().then(setRegistryModels).catch(console.error);
    getActiveModel().then(r => {
      setActiveModel(r?.modelId ?? null);
      if (r?.mode) setInferenceMode(r.mode);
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
    addStatus('info', `Loading model into memory: ${modelId}`);
    const result = await loadQvacModel(modelId, 'local');
    if (result?.success) {
      setActiveModel(result.modelId);
      addStatus('success', `✅ Model loaded and ready: ${result.modelId}`);
    } else {
      addStatus('error', `Load failed: ${result?.error}`);
    }
    setIsLoading(null);
    setInferenceMode('local');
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
    warning: 'text-yellow-400',
    progress: 'text-blue-400',
    info: 'text-gray-400',
  }[stage] ?? 'text-gray-400');

  return (
    <div className="p-8 text-white h-full overflow-y-auto">
      <div className="max-w-5xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Brain className="text-purple-500" size={32} />
            AI Models
          </h1>
          {activeModel && (
            <div className="flex items-center gap-2 bg-purple-900/30 border border-purple-500/40 px-4 py-2 rounded-xl text-sm">
              <CheckCircle2 size={16} className="text-purple-400" />
              <span className="text-purple-300 font-mono truncate max-w-48">{activeModel}</span>
              <button onClick={handleUnload} className="ml-2 text-red-400 hover:text-red-300">
                <Trash2 size={14} />
              </button>
            </div>
          )}
        </div>

        {/* Hardware */}
        {systemSpecs && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-5 shadow-xl">
            <h2 className="text-base font-bold text-gray-300 mb-3 flex items-center gap-2">
              <HardDrive className="text-blue-500" size={18} />
              Hardware
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { label: 'CPU Cores', value: `${systemSpecs.cpus}` },
                { label: 'Arch', value: systemSpecs.arch },
                { label: 'Total RAM', value: `${systemSpecs.totalMemoryGB} GB` },
                { label: 'Free RAM', value: `${systemSpecs.freeMemoryGB} GB` },
              ].map(s => (
                <div key={s.label} className="bg-gray-800/60 p-3 rounded-xl border border-gray-700/50 text-center">
                  <div className="text-xs text-gray-500 mb-1">{s.label}</div>
                  <div className="font-mono font-bold text-white">{s.value}</div>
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
        <div className="flex bg-gray-800/60 rounded-xl p-1 w-max gap-1">
          {['llm', 'embeddings', 'diffusion', 'tts', 'whisper'].map(type => (
            <button
              key={type}
              onClick={() => setModelGroup(type)}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition-colors uppercase ${modelGroup === type ? 'bg-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}
            >
              {type}
            </button>
          ))}
        </div>

        {/* Model List */}
        <div className="space-y-4">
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
                className={`p-5 rounded-2xl border transition-all ${isActive ? 'bg-purple-900/20 border-purple-500/50' : 'bg-gray-900 border-gray-800 hover:border-gray-700'}`}>
                <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                  {/* Info */}
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 mb-1 flex-wrap">
                      <h3 className="font-bold text-gray-200 truncate">{model.name}</h3>
                      {isActive && <span className="text-xs px-2 py-0.5 rounded-full bg-purple-500/20 text-purple-300 border border-purple-500/30">● Active</span>}
                      {isDone && !isActive && <span className="text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">✓ Ready</span>}
                      {isPaused && <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-500/20 text-yellow-400 border border-yellow-500/30">⏸ Paused</span>}
                      {!isRecommended && !isActive && <span className="text-xs px-2 py-0.5 rounded-full bg-yellow-900/40 text-yellow-500 border border-yellow-700/30 flex items-center gap-1"><AlertTriangle size={9} />Needs {requiredRamGB.toFixed(1)}GB</span>}
                    </div>
                    <p className="text-gray-500 font-mono text-xs mb-2 truncate">{model.modelId}</p>
                    <div className="flex flex-wrap gap-3 text-xs text-gray-500 font-mono">
                      <span>Size: {fmtBytes(model.expectedSize)}</span>
                      <span>Engine: {model.engine}</span>
                    </div>

                    {/* Download Progress */}
                    {(isDownloading || (dl && dl.percentage > 0 && dl.percentage < 100) || isPaused) && (
                      <div className="mt-3">
                        <div className="flex justify-between text-xs text-gray-400 mb-1">
                          <span>
                            {isDownloading ? 'Downloading' : isPaused ? 'Paused at' : 'Progress'}{' '}
                            {dl ? `${fmtMB(dl.downloaded)} / ${fmtMB(dl.total || model.expectedSize)}` : ''}
                          </span>
                          <span className="font-bold">{dl?.percentage ?? 0}%</span>
                        </div>
                        <div className="w-full bg-gray-800 rounded-full h-2 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${isPaused ? 'bg-yellow-500' : 'bg-gradient-to-r from-blue-500 to-purple-500'}`}
                            style={{ width: `${dl?.percentage ?? 0}%` }}
                          />
                        </div>
                        {downloadRequestIds[model.modelId] && (
                          <p className="text-xs text-gray-600 font-mono mt-1">
                            requestId: {downloadRequestIds[model.modelId].slice(0, 20)}…
                          </p>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Action Buttons */}
                  <div className="flex items-center gap-2 shrink-0 flex-wrap justify-end">
                    {isActive ? (
                      <button onClick={handleUnload}
                        className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 font-bold border border-red-500/30 text-sm">
                        <Trash2 size={14} /> Unload
                      </button>
                    ) : isDownloading ? (
                      <>
                        {/* PAUSE — cancel({ requestId }) preserves partial file */}
                        <button onClick={() => handlePause(model)}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-yellow-500/20 text-yellow-400 hover:bg-yellow-500/30 font-bold border border-yellow-500/30 text-sm">
                          <Pause size={14} /> Pause
                        </button>
                        {/* DISCARD — cancel({ requestId, clearCache:true }) */}
                        <button onClick={() => handleCancelDiscard(model)}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 font-bold border border-red-500/30 text-sm">
                          <X size={14} /> Discard
                        </button>
                      </>
                    ) : isPaused ? (
                      <>
                        {/* RESUME — re-call downloadAsset(), SDK detects partial file */}
                        <button onClick={() => handleDownload(model)}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-blue-500/20 text-blue-400 hover:bg-blue-500/30 font-bold border border-blue-500/30 text-sm">
                          <RefreshCw size={14} /> Resume
                        </button>
                        <button onClick={() => handleCancelDiscard(model)}
                          className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 font-bold border border-red-500/30 text-sm">
                          <X size={14} /> Discard
                        </button>
                      </>
                    ) : (
                      <>
                        {!isDone && (
                          <button onClick={() => handleDownload(model)} disabled={false}
                            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-300 font-bold border border-gray-600 text-sm">
                            <Download size={14} /> Download
                          </button>
                        )}
                        <button onClick={() => handleLoadLocal(model.modelId)} disabled={isLoading !== null}
                          className={`flex items-center gap-1.5 px-3 py-2 rounded-lg font-bold text-sm border transition-colors ${
                            isLoading === model.modelId
                              ? 'bg-purple-500/50 text-white border-transparent cursor-wait'
                              : 'bg-purple-600 hover:bg-purple-500 text-white border-purple-500'
                          } disabled:opacity-50`}>
                          {isLoading === model.modelId
                            ? <><Loader2 size={14} className="animate-spin" /> Loading…</>
                            : <><Brain size={14} /> Load</>}
                        </button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            );
          })}

          {registryModels.filter(m => m.addon === modelGroup).length === 0 && (
            <div className="text-center text-gray-500 py-12">
              No models found for category "{modelGroup}".
            </div>
          )}
        </div>

        {/* Status Log */}
        {statusLog.length > 0 && (
          <div className="bg-gray-950 border border-gray-800 rounded-2xl p-4">
            <h3 className="text-xs font-bold text-gray-500 uppercase mb-3 flex items-center gap-2">
              <StopCircle size={12} /> QVAC Event Log
            </h3>
            <div className="space-y-1 max-h-48 overflow-y-auto font-mono text-xs">
              {statusLog.map((ev, i) => (
                <div key={i} className="flex gap-2 text-xs">
                  <span className="text-gray-600 shrink-0">{new Date(ev.ts).toLocaleTimeString()}</span>
                  <span className={`shrink-0 uppercase font-bold ${stageColor(ev.stage)}`}>[{ev.stage}]</span>
                  <span className="text-gray-300 break-all">{ev.message}</span>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  );
};
