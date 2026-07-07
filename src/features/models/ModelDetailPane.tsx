import React, { useEffect, useState } from 'react';
import { useParams, useNavigate, useOutletContext } from 'react-router-dom';
import {
  ArrowLeft, Brain, Download, Trash2, Pause, X, Loader2, RefreshCw,
  Copy, Check, FolderOpen, HardDrive, CheckCircle2, AlertTriangle,
} from 'lucide-react';
import { getModelInfo, showModelInFolder, type ModelInfo } from '@/lib/qvac-client';
import { getModelConfig, saveModelConfig, MODEL_CONFIG_DEFAULTS, type ModelLoadConfig } from '@/lib/modelConfigs';
import { PreflightCard } from '@/components/PreflightCard';
import type { ModelsOutletContext } from './ModelsDashboard';

const fmtBytes = (b?: number) => (b ? `${(b / 1e9).toFixed(2)} GB` : '—');
const fmtDate = (d?: string) => (d ? new Date(d).toLocaleString() : '—');

export const ModelDetailPane: React.FC = () => {
  const { modelId } = useParams<{ modelId: string }>();
  const navigate = useNavigate();
  const {
    registryModels, activeModel, systemSpecs, ramGB, isLoading,
    downloadProgress, downloading, paused, downloadRequestIds,
    handleDownload, handlePause, handleCancelDiscard, handleLoadLocal, handleUnload,
  } = useOutletContext<ModelsOutletContext>();

  const decoded = modelId ? decodeURIComponent(modelId) : '';
  const model = registryModels.find(m => m.modelId === decoded);

  const [info, setInfo] = useState<ModelInfo | null>(null);
  const [infoLoading, setInfoLoading] = useState(false);
  const [config, setConfig] = useState<ModelLoadConfig>(MODEL_CONFIG_DEFAULTS);
  const [copied, setCopied] = useState<string | null>(null);

  useEffect(() => {
    if (!model) return;
    setConfig({ ...MODEL_CONFIG_DEFAULTS, ...getModelConfig(model.modelId) });
    setInfoLoading(true);
    // Independent fetch (not reused from the list's hydration) so this pane is
    // correct even when reached by a direct URL / browser back-forward, not just
    // by clicking a row that already had cache info loaded.
    getModelInfo(model.name).then(setInfo).catch(() => setInfo(null)).finally(() => setInfoLoading(false));
  }, [model?.modelId]);

  if (!model) {
    return (
      <div className="h-full flex flex-col items-center justify-center gap-3 p-8 text-center">
        <AlertTriangle size={28} className="text-ink-600" />
        <p className="text-ink-400 text-sm">Model not found — it may not be in the current registry.</p>
        <button onClick={() => navigate('/models')} className="ip-btn ip-btn-ghost">
          <ArrowLeft size={14} /> Back to Models
        </button>
      </div>
    );
  }

  const copy = (label: string, value: string) => {
    navigator.clipboard?.writeText(value).catch(() => {});
    setCopied(label);
    setTimeout(() => setCopied(null), 1200);
  };

  const updateConfig = (patch: Partial<ModelLoadConfig>) => {
    const next = { ...config, ...patch };
    setConfig(next);
    saveModelConfig(model.modelId, next);
  };

  const requiredRamGB = (model.expectedSize * 1.5) / 1e9;
  const isRecommended = ramGB >= requiredRamGB;
  const isActive = activeModel === model.modelId;
  const dl = downloadProgress[model.modelId];
  const isDownloading = downloading.has(model.modelId);
  const isPaused = paused.has(model.modelId);
  const isCached = info?.isCached ?? false;
  const cacheFiles = (info?.cacheFiles ?? []).slice(0, 3);
  const extraFiles = (info?.cacheFiles?.length ?? 0) - cacheFiles.length;

  return (
    <div className="h-full overflow-y-auto">
      <div className="p-4 sm:p-6 max-w-2xl">
        <button onClick={() => navigate('/models')} className="lg:hidden ip-btn ip-btn-ghost mb-4">
          <ArrowLeft size={14} /> Back
        </button>

        {/* Identity */}
        <div className="flex items-start gap-3 mb-1">
          <div className="w-11 h-11 rounded-[11px] grid place-items-center text-brand-700 bg-brand-100 dark:text-[#d9c7ff] dark:bg-none dark:bg-gradient-to-br dark:from-brand-700/40 dark:to-brand2-500/25 shrink-0">
            <Brain size={22} />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-ink-100 break-words">{model.name}</h1>
            <button onClick={() => copy('modelId', model.modelId)} className="flex items-center gap-1.5 text-ink-500 hover:text-ink-300 text-xs ip-mono mt-0.5">
              {model.modelId} {copied === 'modelId' ? <Check size={11} /> : <Copy size={11} />}
            </button>
          </div>
        </div>

        {/* Badges */}
        <div className="flex flex-wrap gap-1.5 mt-3 mb-5">
          <span className="ip-badge ip-badge-blue">{model.addon}</span>
          <span className="text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-ink-900/70 border border-ink-700/60 text-ink-400">{model.engine}</span>
          {model.params && <span className="text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-ink-900/70 border border-ink-700/60 text-ink-400">{model.params}</span>}
          {model.quantization && <span className="text-[10.5px] font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-ink-900/70 border border-ink-700/60 text-ink-400">{model.quantization}</span>}
          {isActive && <span className="ip-chip ip-chip-p2p !normal-case !text-[11px] px-2 py-0.5">● Active</span>}
        </div>

        {/* Preflight */}
        {systemSpecs && (
          <PreflightCard systemSpecs={systemSpecs} modelSizeBytes={model.expectedSize} className="mb-5" />
        )}
        {!isRecommended && !isActive && (
          <div className="flex items-center gap-2 text-amber-500 text-xs mb-5 -mt-3">
            <AlertTriangle size={12} /> Needs ~{requiredRamGB.toFixed(1)} GB RAM to load comfortably.
          </div>
        )}

        {/* Size + checksum */}
        <div className="ip-card p-4 mb-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div>
              <div className="text-[11px] uppercase tracking-wider text-ink-500 mb-1">Download Size</div>
              <div className="ip-mono text-ink-100 ip-tnum">{fmtBytes(model.expectedSize)}</div>
            </div>
            <div>
              <div className="text-[11px] uppercase tracking-wider text-ink-500 mb-1">SHA-256</div>
              <button onClick={() => copy('sha', model.sha256Checksum)} className="ip-mono text-ink-300 text-xs flex items-center gap-1.5 hover:text-ink-100">
                {model.sha256Checksum?.slice(0, 16)}… {copied === 'sha' ? <Check size={11} /> : <Copy size={11} />}
              </button>
            </div>
          </div>
        </div>

        {/* Cache / storage status — real data from getModelInfo, not session guesswork */}
        <div className="ip-card p-4 mb-4">
          <div className="flex items-center gap-2 mb-3">
            <HardDrive size={15} className="text-brand2-500" />
            <span className="text-sm font-semibold text-ink-200">Storage</span>
            {infoLoading && <Loader2 size={12} className="animate-spin text-ink-500 ml-auto" />}
          </div>
          {isCached ? (
            <div className="space-y-2.5">
              <div className="flex items-center gap-2 text-emerald-500 text-sm">
                <CheckCircle2 size={14} /> Cached
                {info?.cachedAt && <span className="text-ink-500 font-normal">· downloaded {fmtDate(info.cachedAt)}</span>}
              </div>
              {cacheFiles.map((f, i) => (
                <div key={i} className="flex items-center gap-2 bg-ink-950/60 border border-ink-700/60 rounded-lg px-3 py-2">
                  <span className="ip-mono text-[11px] text-ink-400 truncate flex-1" title={f.path}>{f.path}</span>
                  <button onClick={() => showModelInFolder(f.path)} className="ip-btn ip-btn-icon !p-1.5 shrink-0" title="Reveal in folder">
                    <FolderOpen size={12} />
                  </button>
                </div>
              ))}
              {extraFiles > 0 && <p className="text-[11px] text-ink-600">+{extraFiles} more shard file{extraFiles === 1 ? '' : 's'}</p>}
              <p className="text-[11px] text-ink-600">
                Deleting a downloaded model isn't supported from the app yet — use "Reveal in folder" and remove the file(s) manually to free space.
              </p>
            </div>
          ) : (
            <p className="text-sm text-ink-500">Not downloaded yet.</p>
          )}
        </div>

        {/* Download progress */}
        {(isDownloading || (dl && dl.percentage > 0 && dl.percentage < 100) || isPaused) && (
          <div className="ip-card p-4 mb-4">
            <div className="flex justify-between text-xs text-ink-400 mb-1.5">
              <span>{isDownloading ? 'Downloading' : 'Paused'}</span>
              <span className="font-bold">{dl?.percentage ?? 0}%</span>
            </div>
            <div className="w-full bg-ink-800 rounded-full h-2 overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-300 ${isPaused ? 'bg-amber-500' : 'bg-gradient-to-r from-brand2-500 to-brand-500'}`}
                style={{ width: `${dl?.percentage ?? 0}%` }}
              />
            </div>
            {downloadRequestIds[model.modelId] && (
              <p className="text-[11px] text-ink-600 ip-mono mt-1.5 truncate">requestId: {downloadRequestIds[model.modelId].slice(0, 24)}…</p>
            )}
          </div>
        )}

        {/* Actions */}
        <div className="flex flex-wrap gap-2 mb-6">
          {isActive ? (
            <button onClick={handleUnload} className="ip-btn ip-btn-danger"><Trash2 size={14} /> Unload</button>
          ) : isDownloading ? (
            <>
              <button onClick={() => handlePause(model)} className="ip-btn bg-amber-500/15 text-amber-500 hover:bg-amber-500/25 border-amber-500/30"><Pause size={14} /> Pause</button>
              <button onClick={() => handleCancelDiscard(model)} className="ip-btn ip-btn-danger"><X size={14} /> Discard</button>
            </>
          ) : isPaused ? (
            <>
              <button onClick={() => handleDownload(model)} className="ip-btn bg-brand2-500/15 text-brand2-500 hover:bg-brand2-500/25 border-brand2-500/30"><RefreshCw size={14} /> Resume</button>
              <button onClick={() => handleCancelDiscard(model)} className="ip-btn ip-btn-danger"><X size={14} /> Discard</button>
            </>
          ) : (
            <>
              {!isCached && (
                <button onClick={() => handleDownload(model)} className="ip-btn ip-btn-ghost"><Download size={14} /> Download</button>
              )}
              <button onClick={() => handleLoadLocal(model.modelId)} disabled={isLoading !== null}
                className={`ip-btn disabled:opacity-50 ${isLoading === model.modelId ? 'bg-brand-500/50 text-white border-transparent cursor-wait' : 'ip-btn-primary'}`}>
                {isLoading === model.modelId ? <><Loader2 size={14} className="animate-spin" /> Loading…</> : <><Brain size={14} /> Load</>}
              </button>
            </>
          )}
        </div>

        {/* Per-model load config */}
        <div className="ip-card p-4">
          <div className="text-sm font-semibold text-ink-200 mb-3">Load Configuration</div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-ink-500 mb-1.5 font-semibold">Context Size</label>
              <input
                type="number" min={128} step={128} value={config.ctx_size}
                onChange={e => { const n = parseInt(e.target.value, 10); updateConfig({ ctx_size: Number.isNaN(n) ? MODEL_CONFIG_DEFAULTS.ctx_size : n }); }}
                className="w-full bg-ink-950/60 border border-ink-700 rounded-lg px-3 py-2 text-sm text-ink-100 focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-ink-500 mb-1.5 font-semibold">GPU Layers</label>
              <input
                type="number" min={0} max={99} value={config.gpu_layers}
                onChange={e => { const n = parseInt(e.target.value, 10); updateConfig({ gpu_layers: Number.isNaN(n) ? MODEL_CONFIG_DEFAULTS.gpu_layers : n }); }}
                className="w-full bg-ink-950/60 border border-ink-700 rounded-lg px-3 py-2 text-sm text-ink-100 focus:outline-none focus:border-brand-500"
              />
            </div>
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-ink-500 mb-1.5 font-semibold">Device</label>
              <select
                value={config.device}
                onChange={e => updateConfig({ device: e.target.value as 'gpu' | 'cpu' })}
                className="w-full bg-ink-950/60 border border-ink-700 rounded-lg px-3 py-2 text-sm text-ink-100 focus:outline-none focus:border-brand-500"
              >
                <option value="gpu">GPU (Vulkan/Metal)</option>
                <option value="cpu">CPU</option>
              </select>
            </div>
          </div>
          <p className="text-[11px] text-ink-600 mt-3">Saved per model — applies the next time you click Load.</p>
        </div>
      </div>
    </div>
  );
};

export default ModelDetailPane;
