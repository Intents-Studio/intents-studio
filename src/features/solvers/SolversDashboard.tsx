import React from 'react';

export const SolversDashboard: React.FC = () => {
  return (
    <div className="flex flex-col h-full bg-gray-950 text-white p-8 overflow-y-auto">
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">Solver Route ⚡</h1>
          <p className="text-gray-400 mt-2">Manage your cross-chain intent liquidity and automated operations.</p>
        </div>
        <button className="bg-emerald-600 hover:bg-emerald-700 font-bold py-2 px-6 rounded-lg transition-colors">
          Start Local Solver
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
        <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl">
          <h3 className="text-gray-400 mb-2">Total Solved (24h)</h3>
          <p className="text-2xl font-mono font-bold">$14,204.00</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl">
          <h3 className="text-gray-400 mb-2">Earned Yield</h3>
          <p className="text-2xl font-mono font-bold text-emerald-500">+$240.50</p>
        </div>
        <div className="bg-gray-900 border border-gray-800 p-6 rounded-xl">
          <h3 className="text-gray-400 mb-2">Active Cross-Chain Intents</h3>
          <p className="text-2xl font-mono font-bold">12</p>
        </div>
      </div>

      <h2 className="text-xl font-bold mb-4">Pending Network Intents</h2>
      <div className="bg-gray-900 rounded-xl border border-gray-800 overflow-hidden">
        <table className="w-full text-left">
          <thead className="bg-gray-800 border-b border-gray-700 text-gray-400">
            <tr>
              <th className="p-4">Intent ID</th>
              <th className="p-4">Route</th>
              <th className="p-4">Value</th>
              <th className="p-4">Status</th>
              <th className="p-4">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-800">
            <tr className="hover:bg-gray-800/50 transition-colors">
              <td className="p-4 font-mono text-sm">#int_8849...</td>
              <td className="p-4 font-bold">USDT → SOL</td>
              <td className="p-4 font-mono">$5,000</td>
              <td className="p-4 text-yellow-500">Pending Execution</td>
              <td className="p-4">
                <button className="bg-orange-500 hover:bg-orange-600 text-sm px-4 py-2 rounded-lg font-bold">Execute via MCP</button>
              </td>
            </tr>
            <tr className="hover:bg-gray-800/50 transition-colors">
              <td className="p-4 font-mono text-sm">#int_1234...</td>
              <td className="p-4 font-bold">BCH → USDT</td>
              <td className="p-4 font-mono">$1,200</td>
              <td className="p-4 text-emerald-500">Solved</td>
              <td className="p-4 text-gray-500 italic">Completed</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  );
};
