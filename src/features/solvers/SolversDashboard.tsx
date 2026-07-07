import React from 'react';
import { Zap } from 'lucide-react';

const STATS = [
  { label: 'Total Solved (24h)', value: '$14,204.00' },
  { label: 'Earned Yield', value: '+$240.50', tone: 'text-emerald-500' },
  { label: 'Active Cross-Chain Intents', value: '12' },
];

const INTENTS = [
  { id: '#int_8849...', route: 'USDT → SOL', value: '$5,000', status: 'Pending Execution', tone: 'text-amber-500', action: 'Execute via MCP' },
  { id: '#int_1234...', route: 'BCH → USDT', value: '$1,200', status: 'Solved', tone: 'text-emerald-500', action: null },
];

export const SolversDashboard: React.FC = () => {
  return (
    <div className="flex flex-col h-full ip-surface p-4 sm:p-6 md:p-8 overflow-y-auto">
      <div className="flex flex-wrap justify-between items-center gap-4 mb-6 md:mb-8">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-ink-100 flex items-center gap-2">
            Solver Route <Zap size={24} className="text-brand-500" />
          </h1>
          <p className="text-ink-400 mt-2 text-sm sm:text-base">Manage your cross-chain intent liquidity and automated operations.</p>
        </div>
        <button className="ip-btn bg-emerald-600 hover:bg-emerald-500 text-white !py-2.5 !px-6">
          Start Local Solver
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6 mb-6 md:mb-8">
        {STATS.map(s => (
          <div key={s.label} className="ip-card p-5 sm:p-6">
            <h3 className="text-ink-500 mb-2 text-sm">{s.label}</h3>
            <p className={`text-xl sm:text-2xl ip-mono font-bold ip-tnum ${s.tone ?? 'text-ink-100'}`}>{s.value}</p>
          </div>
        ))}
      </div>

      <h2 className="text-lg sm:text-xl font-bold text-ink-100 mb-4">Pending Network Intents</h2>
      <div className="ip-card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left min-w-[640px]">
            <thead className="bg-ink-900/60 border-b border-ink-700/60 text-ink-500">
              <tr>
                <th className="p-4 text-sm font-semibold">Intent ID</th>
                <th className="p-4 text-sm font-semibold">Route</th>
                <th className="p-4 text-sm font-semibold">Value</th>
                <th className="p-4 text-sm font-semibold">Status</th>
                <th className="p-4 text-sm font-semibold">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink-800/60">
              {INTENTS.map(intent => (
                <tr key={intent.id} className="hover:bg-ink-900/40 transition-colors">
                  <td className="p-4 ip-mono text-sm text-ink-300">{intent.id}</td>
                  <td className="p-4 font-bold text-ink-100">{intent.route}</td>
                  <td className="p-4 ip-mono text-ink-200 ip-tnum">{intent.value}</td>
                  <td className={`p-4 ${intent.tone}`}>{intent.status}</td>
                  <td className="p-4">
                    {intent.action ? (
                      <button className="ip-btn ip-btn-primary !text-sm !px-4 !py-2">{intent.action}</button>
                    ) : (
                      <span className="text-ink-600 italic text-sm">Completed</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
