import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Download, ChevronUp, ChevronDown, X } from 'lucide-react';
import { onDownloadRegistered, onModelDownloadProgress, getModelRegistryList } from '@/lib/qvac-client';

interface TrayEntry {
  modelSrc: string;
  percentage: number;
  downloaded: number;
  total: number;
}

const fmtMB = (b: number) => `${(b / 1e6).toFixed(0)} MB`;

// App-shell-level widget so a download started from any page (Models, Marketplace's
// "my node" background setup, …) stays visible no matter where the user navigates —
// today that progress is only shown inside ModelsDashboard's own model list, filtered
// to whichever group tab happens to be selected.
export const DownloadTray: React.FC = () => {
  const [entries, setEntries] = useState<Record<string, TrayEntry>>({});
  const [names, setNames] = useState<Record<string, string>>({});
  const [expanded, setExpanded] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    getModelRegistryList().then(list => {
      const map: Record<string, string> = {};
      for (const m of list) map[m.modelId] = m.name || m.modelId;
      setNames(map);
    }).catch(() => {});

    const unsubReg = onDownloadRegistered(({ modelSrc }) => {
      setEntries(prev => ({ ...prev, [modelSrc]: prev[modelSrc] ?? { modelSrc, percentage: 0, downloaded: 0, total: 0 } }));
    });
    const unsubProg = onModelDownloadProgress((p) => {
      setEntries(prev => ({ ...prev, [p.modelSrc]: { modelSrc: p.modelSrc, percentage: p.percentage, downloaded: p.downloaded, total: p.total } }));
      if (p.percentage >= 100) {
        setTimeout(() => setEntries(prev => { const n = { ...prev }; delete n[p.modelSrc]; return n; }), 2500);
      }
    });
    return () => { unsubReg(); unsubProg(); };
  }, []);

  const dismiss = (modelSrc: string) => setEntries(prev => { const n = { ...prev }; delete n[modelSrc]; return n; });

  const list = Object.values(entries);
  if (list.length === 0) return null;

  const overallPct = Math.round(list.reduce((sum, e) => sum + e.percentage, 0) / list.length);

  return (
    <div className="fixed bottom-4 right-4 z-[150] w-72 ip-card shadow-panel overflow-hidden">
      <button
        onClick={() => setExpanded(e => !e)}
        className="w-full flex items-center gap-2.5 px-3.5 py-2.5 text-left"
      >
        <Download size={14} className="text-brand2-400 shrink-0" />
        <span className="text-[12.5px] font-semibold text-ink-100 flex-1">
          {list.length} download{list.length === 1 ? '' : 's'} · {overallPct}%
        </span>
        {expanded ? <ChevronDown size={14} className="text-ink-500" /> : <ChevronUp size={14} className="text-ink-500" />}
      </button>
      {expanded && (
        <div className="border-t border-ink-700/50 max-h-64 overflow-y-auto">
          {list.map(e => (
            <div key={e.modelSrc} className="px-3.5 py-2.5 border-b border-ink-800/60 last:border-b-0">
              <div className="flex items-center gap-2 mb-1.5">
                <button
                  onClick={() => navigate('/models')}
                  className="text-[12px] text-ink-200 hover:text-brand2-400 truncate flex-1 text-left"
                  title="Manage in Models tab"
                >
                  {names[e.modelSrc] ?? e.modelSrc}
                </button>
                <span className="ip-mono text-[11px] text-ink-500 shrink-0">{e.percentage}%</span>
                <button onClick={() => dismiss(e.modelSrc)} className="text-ink-600 hover:text-ink-300 shrink-0">
                  <X size={12} />
                </button>
              </div>
              <div className="w-full bg-ink-800 rounded-full h-1.5 overflow-hidden">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand2-500 to-brand-500 transition-all duration-300"
                  style={{ width: `${e.percentage}%` }}
                />
              </div>
              {e.total > 0 && (
                <div className="text-[10.5px] text-ink-600 mt-1 ip-mono">{fmtMB(e.downloaded)} / {fmtMB(e.total)}</div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DownloadTray;
