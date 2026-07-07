import React from 'react';
import { AlertTriangle, CheckCircle2, XCircle, Cpu } from 'lucide-react';
import type { SystemSpecs } from '@/lib/qvac-client';

// QVAC's own system-requirements doc: "below 4 GB [free], most LLMs will fail to load."
// Below ~2 GB free the Bare inference worker tends to hang allocating the model and gets
// SIGTERM'd at a fixed 30s RPC-init timeout instead of failing cleanly — see
// docs/architecture/LOCAL_MODEL_SERVER.md §0 for the field-verified failure signature.
const CRITICAL_FREE_GB = 2;
const MIN_FREE_GB = 4;

export interface PreflightCardProps {
  systemSpecs: SystemSpecs | null;
  /** Size in bytes of a specific model being considered — narrows the check to that model. */
  modelSizeBytes?: number;
  compact?: boolean;
  className?: string;
}

type Level = 'ok' | 'warn' | 'critical';

function assess(freeGB: number, requiredGB: number): { level: Level; message: string } {
  if (freeGB < CRITICAL_FREE_GB) {
    return {
      level: 'critical',
      message: `Only ${freeGB.toFixed(1)} GB free — the inference worker will likely hang and time out. Close other apps before loading a model.`,
    };
  }
  if (freeGB < requiredGB) {
    return {
      level: 'warn',
      message: `${freeGB.toFixed(1)} GB free, ~${requiredGB.toFixed(1)} GB recommended for this model. Loading may be slow or fail.`,
    };
  }
  if (freeGB < MIN_FREE_GB) {
    return {
      level: 'warn',
      message: `${freeGB.toFixed(1)} GB free — QVAC recommends 4 GB+ free for reliable local inference.`,
    };
  }
  return { level: 'ok', message: `${freeGB.toFixed(1)} GB free — plenty of headroom for local inference.` };
}

const LEVEL_STYLE: Record<Level, { border: string; bg: string; text: string; Icon: React.ElementType }> = {
  ok: { border: 'border-emerald-500/30', bg: 'bg-emerald-500/[.06]', text: 'text-emerald-400', Icon: CheckCircle2 },
  warn: { border: 'border-amber-500/30', bg: 'bg-amber-500/[.08]', text: 'text-amber-400', Icon: AlertTriangle },
  critical: { border: 'border-red-500/40', bg: 'bg-red-500/[.08]', text: 'text-red-400', Icon: XCircle },
};

export const PreflightCard: React.FC<PreflightCardProps> = ({ systemSpecs, modelSizeBytes, compact, className = '' }) => {
  if (!systemSpecs) return null;

  const freeGB = parseFloat(systemSpecs.freeMemoryGB);
  const requiredGB = modelSizeBytes ? (modelSizeBytes * 1.5) / 1e9 : MIN_FREE_GB;
  const { level, message } = assess(freeGB, requiredGB);
  const { border, bg, text, Icon } = LEVEL_STYLE[level];

  if (compact) {
    return (
      <div className={`flex items-center gap-2 text-xs ${text} ${className}`}>
        <Icon size={13} className="shrink-0" />
        <span>{message}</span>
      </div>
    );
  }

  return (
    <div className={`flex items-start gap-3 p-3.5 rounded-[12px] border ${border} ${bg} ${className}`}>
      <Icon size={17} className={`shrink-0 mt-0.5 ${text}`} />
      <div className="min-w-0">
        <div className={`text-[13px] font-semibold ${text}`}>
          {level === 'ok' ? 'Ready for local inference' : level === 'warn' ? 'Low free memory' : 'Critical — inference will likely fail'}
        </div>
        <p className="text-ink-400 text-xs mt-0.5">{message}</p>
      </div>
      <div className="ml-auto flex items-center gap-1.5 text-ink-500 text-xs shrink-0 ip-mono">
        <Cpu size={13} /> {systemSpecs.cpus}c
      </div>
    </div>
  );
};

export default PreflightCard;
