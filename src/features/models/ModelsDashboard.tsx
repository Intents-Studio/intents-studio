import React, { useEffect, useState, useRef, useCallback } from 'react';
import {
  Brain, Download, Cpu, HardDrive, Trash2, Network, Plus, RefreshCw,
  Wifi, WifiOff, Loader2, CheckCircle2, XCircle, AlertTriangle, FlaskConical, Link
} from 'lucide-react';
import {
  getSystemSpecs, loadQvacModel, unloadQvacModel, getActiveModel,
  p2pGetPeers, p2pAddPeer, p2pRemovePeer, p2pPingPeer, p2pConnectProvider,
  p2pTestInference, downloadModel, onModelDownloadProgress
} from '@/lib/qvac-client';
import type { SystemSpecs, Peer } from '@/lib/qvac-client';

const AVAILABLE_MODELS = [
  {
    id: 'LLAMA_3_2_1B_INST_Q4_0',
    name: 'LLaMA 3.2 (1B Instruct Q4)',
    sizeGB: 1.2,
    totalBytes: 1_200_000_000,
    recommendedMemory: 4,
    description: 'Lightweight local model ideal for basic intent routing. Best for 4GB+ RAM.'
  },
  {
    id: 'LLAMA_3_8B_INST_Q4_0',
    name: 'LLaMA 3 (8B Instruct Q4)',
    sizeGB: 4.7,
    totalBytes: 4_700_000_000,
    recommendedMemory: 16,
    description: 'Powerful reasoning model. Best for complex cross-chain planning. Requires 16GB+ RAM.'
  },
  {
    id: 'MISTRAL_7B_INST_Q4_0',
    name: 'Mistral 7B',
    sizeGB: 4.1,
    totalBytes: 4_100_000_000,
    recommendedMemory: 16,
    description: 'Excellent open-weight model with strong performance on instruction following.'
  }
];

interface DownloadProgress {
  percentage: number;
  downloaded: number;
  total: number;
}

export const ModelsDashboard: React.FC = () => {
  const [systemSpecs, setSystemSpecs] = useState<SystemSpecs | null>(null);
  const [activeModel, setActiveModel] = useState<string | null>(null);
  const [inferenceMode, setInferenceMode] = useState<'local' | 'p2p'>('local');
  const [isLoading, setIsLoading] = useState<string | null>(null);

  // Download progress per model
  const [downloadProgress, setDownloadProgress] = useState<Record<string, DownloadProgress>>({});
  const [downloading, setDownloading] = useState<string | null>(null);
  const [downloaded, setDownloaded] = useState<Set<string>>(new Set());

  // P2P Peer Registry
  const [peers, setPeers] = useState<Peer[]>([]);
  const [newPeerKey, setNewPeerKey] = useState('');
  const [newPeerAlias, setNewPeerAlias] = useState('');
  const [pingingPeer, setPingingPeer] = useState<string | null>(null);
  const [connectingPeer, setConnectingPeer] = useState<string | null>(null);
  const [connectedProvider, setConnectedProvider] = useState<string | null>(null);
  const [testResult, setTestResult] = useState<{ success: boolean; response?: string; latencyMs?: number; error?: string } | null>(null);
  const [testingInference, setTestingInference] = useState(false);
  const pollTimerRef = useRef<number | null>(null);

  // ── Init ──
  useEffect(() => {
    getSystemSpecs().then(setSystemSpecs).catch(console.error);
    getActiveModel().then(r => {
      setActiveModel(r.modelId);
      if (r.mode) setInferenceMode(r.mode);
      if (r.providerKey) setConnectedProvider(r.providerKey);
    }).catch(console.error);
    p2pGetPeers().then(setPeers).catch(console.error);

    // Subscribe to download progress events
    const unsub = onModelDownloadProgress((prog) => {
      setDownloadProgress(prev => ({
        ...prev,
        [prog.modelSrc]: { percentage: prog.percentage, downloaded: prog.downloaded, total: prog.total }
      }));
      if (prog.percentage >= 100) {
        setTimeout(() => {
          setDownloaded(prev => new Set([...prev, prog.modelSrc]));
          setDownloading(null);
        }, 500);
      }
    });
    return () => {
      unsub();
      if (pollTimerRef.current) window.clearInterval(pollTimerRef.current);
    };
  }, []);

  // Auto-poll known peers every 30s
  const refreshPeers = useCallback(async () => {
    const fresh = await p2pGetPeers();
    setPeers(fresh);
  }, []);

  useEffect(() => {
    pollTimerRef.current = window.setInterval(refreshPeers, 30000);
    return () => { if (pollTimerRef.current) window.clearInterval(pollTimerRef.current); };
  }, [refreshPeers]);

  // ── Handlers ──
  const handleDownload = async (model: typeof AVAILABLE_MODELS[0]) => {
    setDownloading(model.id);
    setDownloadProgress(prev => ({ ...prev, [model.id]: { percentage: 0, downloaded: 0, total: model.totalBytes } }));
    await downloadModel(model.id, model.totalBytes);
  };

  const handleLoadLocal = async (modelId: string) => {
    setIsLoading(modelId);
    const result = await loadQvacModel(modelId, 'local');
    if (result.success) setActiveModel(result.modelId);
    setIsLoading(null);
    setInferenceMode('local');
  };

  const handleUnload = async () => {
    await unloadQvacModel();
    setActiveModel(null);
    setConnectedProvider(null);
  };

  const handleAddPeer = async () => {
    if (!newPeerKey.trim()) return;
    const res = await p2pAddPeer(newPeerKey.trim(), newPeerAlias.trim());
    if (res.success) {
      setNewPeerKey('');
      setNewPeerAlias('');
      refreshPeers();
    }
  };

  const handlePingPeer = async (publicKey: string) => {
    setPingingPeer(publicKey);
    await p2pPingPeer(publicKey);
    await refreshPeers();
    setPingingPeer(null);
  };

  const handleConnectProvider = async (peer: Peer, modelId: string) => {
    setConnectingPeer(peer.publicKey);
    const result = await p2pConnectProvider(peer.publicKey, modelId);
    if (result.success) {
      setActiveModel(result.modelId);
      setConnectedProvider(peer.publicKey);
      setInferenceMode('p2p');
      setTestResult(null);
    } else {
      alert('Connection failed: ' + result.error);
    }
    setConnectingPeer(null);
  };

  const handleTestInference = async () => {
    setTestingInference(true);
    setTestResult(null);
    const res = await p2pTestInference();
    setTestResult(res);
    setTestingInference(false);
  };

  const handlePingAll = async () => {
    for (const peer of peers) {
      setPingingPeer(peer.publicKey);
      await p2pPingPeer(peer.publicKey);
      await refreshPeers();
      setPingingPeer(null);
    }
  };

  const ramGB = systemSpecs ? parseFloat(systemSpecs.totalMemoryGB) : 0;

  const fmtBytes = (b: number) => `${(b / 1e9).toFixed(1)} GB`;

  const statusColor = (s: Peer['status']) =>
    s === 'online' ? 'text-emerald-400' : s === 'offline' ? 'text-red-400' : 'text-yellow-400';
  const StatusIcon = ({ s }: { s: Peer['status'] }) =>
    s === 'online' ? <Wifi size={14} className="text-emerald-400" /> :
    s === 'offline' ? <WifiOff size={14} className="text-red-400" /> :
    <Loader2 size={14} className="text-yellow-400 animate-spin" />;

  // Active model to use when connecting P2P — default to smallest
  const [selectedModelForP2P, setSelectedModelForP2P] = useState(AVAILABLE_MODELS[0].id);

  return (
    <div className="p-8 text-white h-full overflow-y-auto">
      <div className="max-w-4xl mx-auto space-y-6">

        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold flex items-center gap-3">
            <Brain className="text-purple-500" size={32} />
            AI Models & P2P Swarm
          </h1>
          {activeModel && (
            <div className="flex items-center gap-2 bg-purple-900/30 border border-purple-500/40 px-4 py-2 rounded-xl text-sm">
              <CheckCircle2 size={16} className="text-purple-400" />
              <span className="text-purple-300 font-mono truncate max-w-48">{activeModel}</span>
            </div>
          )}
        </div>

        {/* Hardware Assessment */}
        {systemSpecs && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-300 mb-4 flex items-center gap-2">
              <HardDrive className="text-blue-500" size={20} />
              Hardware Assessment
            </h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
              {[
                { label: 'CPU', value: `${systemSpecs.cpus} cores` },
                { label: 'Arch', value: systemSpecs.arch },
                { label: 'Total RAM', value: `${systemSpecs.totalMemoryGB} GB` },
                { label: 'Free RAM', value: `${systemSpecs.freeMemoryGB} GB` }
              ].map(s => (
                <div key={s.label} className="bg-gray-800/50 p-3 rounded-xl border border-gray-700/50 text-center">
                  <div className="text-xs text-gray-500 mb-1">{s.label}</div>
                  <div className="font-mono font-bold text-white">{s.value}</div>
                </div>
              ))}
            </div>

            {/* Inference Mode Toggle */}
            <div className="bg-blue-900/20 border border-blue-500/30 rounded-xl p-4">
              <p className="text-gray-400 text-sm mb-3">
                <span className="text-blue-400 font-bold">Execution Mode: </span>
                Run inference on your device or delegate to a QVAC peer via Hyperswarm DHT.
                {ramGB < 8 && <span className="text-yellow-400 ml-2">⚠ Low RAM detected — P2P Swarm recommended.</span>}
              </p>
              <div className="flex bg-gray-800 rounded-lg p-1 w-max">
                <button onClick={() => setInferenceMode('local')}
                  className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors flex items-center gap-2 ${inferenceMode === 'local' ? 'bg-blue-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}>
                  <Cpu size={14} /> Local Compute
                </button>
                <button onClick={() => setInferenceMode('p2p')}
                  className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors flex items-center gap-2 ${inferenceMode === 'p2p' ? 'bg-purple-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}>
                  <Network size={14} /> P2P Swarm
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ── LOCAL MODELS ── */}
        {inferenceMode === 'local' && (
          <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl">
            <h2 className="text-lg font-bold text-gray-300 mb-5 flex items-center gap-2">
              <Cpu className="text-blue-400" size={20} /> Local Models
            </h2>
            <div className="space-y-4">
              {AVAILABLE_MODELS.map((model) => {
                const isRecommended = ramGB >= model.recommendedMemory;
                const isActive = activeModel?.includes(model.id);
                const dl = downloadProgress[model.id];
                const isDownloading = downloading === model.id;
                const isDone = downloaded.has(model.id);

                return (
                  <div key={model.id} className={`p-5 rounded-xl border transition-all ${isActive ? 'bg-purple-900/20 border-purple-500/50' : 'bg-gray-800/50 border-gray-700/50 hover:bg-gray-800'}`}>
                    <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <h3 className="font-bold text-gray-200">{model.name}</h3>
                          {!isRecommended && <span className="text-xs px-2 py-0.5 rounded bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 flex items-center gap-1"><AlertTriangle size={10} /> Needs {model.recommendedMemory}GB RAM</span>}
                          {isActive && <span className="text-xs px-2 py-0.5 rounded bg-purple-500/20 text-purple-400 border border-purple-500/30">● Active</span>}
                          {isDone && !isActive && <span className="text-xs px-2 py-0.5 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">Downloaded</span>}
                        </div>
                        <p className="text-gray-400 text-sm mb-2">{model.description}</p>
                        <div className="flex items-center gap-4 text-xs font-mono text-gray-500">
                          <span>Size: {model.sizeGB} GB</span>
                          <span>Min RAM: {model.recommendedMemory} GB</span>
                        </div>

                        {/* Download Progress Bar */}
                        {(isDownloading || (dl && dl.percentage < 100)) && (
                          <div className="mt-3">
                            <div className="flex justify-between text-xs text-gray-400 mb-1">
                              <span>Downloading... {fmtBytes(dl?.downloaded || 0)} / {fmtBytes(dl?.total || model.totalBytes)}</span>
                              <span>{dl?.percentage || 0}%</span>
                            </div>
                            <div className="w-full bg-gray-700 rounded-full h-2 overflow-hidden">
                              <div className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300 rounded-full"
                                style={{ width: `${dl?.percentage || 0}%` }} />
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        {isActive ? (
                          <button onClick={handleUnload}
                            className="flex items-center gap-2 px-3 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 font-bold border border-red-500/30 text-sm">
                            <Trash2 size={14} /> Unload
                          </button>
                        ) : (
                          <>
                            {!isDone && !isDownloading && (
                              <button onClick={() => handleDownload(model)} disabled={!!downloading}
                                className="flex items-center gap-2 px-3 py-2 rounded-lg bg-gray-700 hover:bg-gray-600 text-gray-300 font-bold border border-gray-600 text-sm disabled:opacity-40">
                                <Download size={14} /> Download
                              </button>
                            )}
                            {isDownloading && (
                              <div className="flex items-center gap-2 text-blue-400 text-sm">
                                <Loader2 size={14} className="animate-spin" /> Downloading...
                              </div>
                            )}
                            {(isDone || (!isDownloading && !isDone)) && (
                              <button onClick={() => handleLoadLocal(model.id)} disabled={isLoading !== null}
                                className={`flex items-center gap-2 px-3 py-2 rounded-lg font-bold text-sm border transition-colors ${isLoading === model.id ? 'bg-purple-500/50 text-white border-transparent cursor-wait' : 'bg-purple-600 hover:bg-purple-500 text-white border-purple-500'} disabled:opacity-50`}>
                                {isLoading === model.id ? <><Loader2 size={14} className="animate-spin" /> Loading...</> : <><Brain size={14} /> Load</>}
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ── P2P SWARM SECTION ── */}
        {inferenceMode === 'p2p' && (
          <div className="space-y-4">
            {/* How it works callout */}
            <div className="bg-purple-900/20 border border-purple-500/30 rounded-2xl p-5">
              <h3 className="text-purple-300 font-bold mb-2 flex items-center gap-2"><Network size={16} />How QVAC P2P Works</h3>
              <p className="text-gray-400 text-sm leading-relaxed">
                QVAC uses <span className="text-purple-300 font-mono">Hyperswarm DHT</span> for direct peer-to-peer connections. There is no central peer registry.
                To connect to a provider, you need their <span className="text-purple-300">Provider Public Key</span> (shared out-of-band).
                The QVAC SDK handles NAT traversal via blind relay nodes automatically.
                First connect can take <span className="text-yellow-400">15–45s</span> (cold DHT bootstrap), subsequent connections are sub-second.
              </p>
            </div>

            {/* Add Peer */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl">
              <h2 className="text-lg font-bold text-gray-300 mb-4 flex items-center gap-2">
                <Plus className="text-purple-400" size={20} /> Add P2P Provider
              </h2>
              <p className="text-gray-500 text-sm mb-4">
                Paste a QVAC provider's public key (64-char hex, e.g. from <code className="text-purple-300">startQVACProvider()</code>) to add them to your peer registry.
              </p>
              <div className="flex gap-3 flex-col sm:flex-row">
                <input value={newPeerKey} onChange={e => setNewPeerKey(e.target.value)}
                  placeholder="Provider Public Key (64-char hex)..."
                  className="flex-1 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-white font-mono text-sm focus:outline-none focus:border-purple-500" />
                <input value={newPeerAlias} onChange={e => setNewPeerAlias(e.target.value)}
                  placeholder="Alias (optional)"
                  className="w-40 bg-gray-800 border border-gray-700 rounded-xl px-4 py-2 text-white text-sm focus:outline-none focus:border-purple-500" />
                <button onClick={handleAddPeer}
                  className="flex items-center gap-2 px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white font-bold rounded-xl transition-colors">
                  <Plus size={16} /> Add
                </button>
              </div>
            </div>

            {/* Peer List */}
            <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 shadow-xl">
              <div className="flex items-center justify-between mb-5">
                <h2 className="text-lg font-bold text-gray-300 flex items-center gap-2">
                  <Wifi className="text-emerald-400" size={20} /> Peer Registry
                </h2>
                <div className="flex gap-2">
                  <button onClick={handlePingAll} disabled={peers.length === 0 || pingingPeer !== null}
                    className="flex items-center gap-2 px-3 py-1.5 text-sm bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg border border-gray-700 font-bold disabled:opacity-40">
                    <RefreshCw size={14} className={pingingPeer ? 'animate-spin' : ''} /> Ping All
                  </button>
                </div>
              </div>

              {peers.length === 0 && (
                <div className="text-center text-gray-500 py-8">
                  <WifiOff size={32} className="mx-auto mb-3 opacity-40" />
                  <p>No peers added yet. Add a provider public key above to get started.</p>
                </div>
              )}

              <div className="space-y-3">
                {peers.map(peer => {
                  const isConnectedProvider = connectedProvider === peer.publicKey;
                  return (
                    <div key={peer.publicKey} className={`p-4 rounded-xl border transition-all ${isConnectedProvider ? 'bg-purple-900/20 border-purple-500/50' : 'bg-gray-800/50 border-gray-700/50'}`}>
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="flex items-center gap-3 flex-1 min-w-0">
                          <StatusIcon s={peer.status} />
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-gray-200">{peer.alias}</span>
                              <span className={`text-xs font-mono ${statusColor(peer.status)}`}>{peer.status}</span>
                              {isConnectedProvider && <span className="text-xs px-2 py-0.5 rounded bg-purple-500/20 text-purple-300 border border-purple-500/30">● Connected</span>}
                            </div>
                            <div className="font-mono text-xs text-gray-500 truncate">{peer.publicKey}</div>
                            {peer.lastSeen > 0 && (
                              <div className="text-xs text-gray-600 mt-0.5">
                                Last seen: {new Date(peer.lastSeen).toLocaleTimeString()}
                              </div>
                            )}
                          </div>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          <button onClick={() => handlePingPeer(peer.publicKey)} disabled={pingingPeer === peer.publicKey}
                            className="flex items-center gap-1 px-3 py-1.5 text-xs bg-gray-700 hover:bg-gray-600 text-gray-300 rounded-lg border border-gray-600 font-bold">
                            {pingingPeer === peer.publicKey ? <Loader2 size={12} className="animate-spin" /> : <RefreshCw size={12} />} Ping
                          </button>

                          {/* Model selector for P2P connect */}
                          <select value={selectedModelForP2P} onChange={e => setSelectedModelForP2P(e.target.value)}
                            className="bg-gray-700 border border-gray-600 text-gray-300 text-xs rounded-lg px-2 py-1.5 focus:outline-none">
                            {AVAILABLE_MODELS.map(m => <option key={m.id} value={m.id}>{m.name}</option>)}
                          </select>

                          <button onClick={() => handleConnectProvider(peer, selectedModelForP2P)}
                            disabled={connectingPeer === peer.publicKey || peer.status === 'offline'}
                            className={`flex items-center gap-1 px-3 py-1.5 text-xs font-bold rounded-lg border transition-colors ${isConnectedProvider ? 'bg-purple-700 border-purple-500 text-white' : 'bg-purple-600 hover:bg-purple-500 border-purple-500 text-white'} disabled:opacity-40`}>
                            {connectingPeer === peer.publicKey ? <Loader2 size={12} className="animate-spin" /> : <Link size={12} />}
                            {isConnectedProvider ? 'Reconnect' : 'Connect'}
                          </button>

                          <button onClick={() => { p2pRemovePeer(peer.publicKey); refreshPeers(); }}
                            className="p-1.5 text-red-400 hover:bg-red-500/20 rounded-lg transition-colors">
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Test Inference */}
            {connectedProvider && (
              <div className="bg-gray-900 border border-emerald-500/30 rounded-2xl p-6 shadow-xl">
                <h2 className="text-lg font-bold text-gray-300 mb-4 flex items-center gap-2">
                  <FlaskConical className="text-emerald-400" size={20} /> Test P2P Inference
                </h2>
                <p className="text-gray-400 text-sm mb-4">
                  Run a test completion against provider <code className="text-purple-300 font-mono">{connectedProvider.slice(0, 16)}...</code>
                </p>
                <button onClick={handleTestInference} disabled={testingInference}
                  className="flex items-center gap-2 px-5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded-xl transition-colors disabled:opacity-50 mb-4">
                  {testingInference ? <><Loader2 size={16} className="animate-spin" />Running inference...</> : <><FlaskConical size={16} />Run Test</>}
                </button>

                {testResult && (
                  <div className={`p-4 rounded-xl border ${testResult.success ? 'bg-emerald-900/20 border-emerald-500/30' : 'bg-red-900/20 border-red-500/30'}`}>
                    {testResult.success ? (
                      <>
                        <div className="flex items-center gap-2 text-emerald-400 font-bold mb-2">
                          <CheckCircle2 size={16} /> Inference Successful — {testResult.latencyMs}ms
                        </div>
                        <p className="text-gray-300 text-sm font-mono bg-gray-900/50 rounded-lg p-3">{testResult.response}</p>
                      </>
                    ) : (
                      <div className="flex items-center gap-2 text-red-400">
                        <XCircle size={16} /> {testResult.error}
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
