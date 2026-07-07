import React, { useEffect, useState } from 'react';
import { Cpu, MemoryStick, Play, CheckCircle, RefreshCw, XCircle, Settings, Store, Globe } from 'lucide-react';
import {
  type MarketplaceListing,
  getMarketplaceListings,
  addMarketplaceListing,
  removeMarketplaceListing,
  getMyListing,
  saveMyListing,
  p2pPingPeer,
  p2pConnectProvider,
  p2pSubmitPaymentProof,
  getModelRegistryList,
  downloadModel,
  type ModelRegistryEntry
} from '../../lib/qvac-client';
import { useWDK } from '../../context/WDKProvider';

// We'll import the modal in the next step
import { X402PaymentModal } from '../../components/wallet/X402PaymentModal';

export const MarketplaceDashboard: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'browse' | 'my-listing'>('browse');
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [registryModels, setRegistryModels] = useState<ModelRegistryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const { seedPhrase } = useWDK();

  // Modal state
  const [paymentModalOpen, setPaymentModalOpen] = useState(false);
  const [paymentChallenge, setPaymentChallenge] = useState<any>(null);
  const [pendingProviderKey, setPendingProviderKey] = useState<string | null>(null);

  // My Listing State
  const [myListing, setMyListingState] = useState<Partial<MarketplaceListing>>({
    name: 'My QVAC Node',
    description: 'High performance local node',
    pricePerRequest: 0.5,
    expectedToken: 'USDC',
    paymentWalletAddress: '',
    supportedModels: ['LLAMA_3_2_1B_INST_Q4_0'],
    specs: { cpu: 'Apple M2', ram: 16, arch: 'arm64' },
    status: 'online'
  });

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    const [fetchedListings, myFetchedListing, fetchedRegistry] = await Promise.all([
      getMarketplaceListings(),
      getMyListing(),
      getModelRegistryList()
    ]);
    setListings(fetchedListings);
    setRegistryModels(fetchedRegistry);
    if (myFetchedListing) {
      setMyListingState(myFetchedListing);
    }
    setLoading(false);
  };

  const pingPeer = async (publicKey: string) => {
    setListings(prev => prev.map(l => l.providerPublicKey === publicKey ? { ...l, status: 'checking' } : l));
    const res = await p2pPingPeer(publicKey);
    setListings(prev => prev.map(l => l.providerPublicKey === publicKey ? { ...l, status: res.online ? 'online' : 'offline' } : l));
  };

  const connectToProvider = async (publicKey: string) => {
    // Attempt connection
    const res = await p2pConnectProvider(publicKey, 'LLAMA_3_2_1B_INST_Q4_0');

    if (!res.success && res.error === 'Payment Required' && res.x402Challenge) {
      // Intercept with X402 Modal
      setPaymentChallenge(res.x402Challenge);
      setPendingProviderKey(publicKey);
      setPaymentModalOpen(true);
    } else if (res.success) {
      alert(`Connected successfully to provider: ${publicKey.slice(0, 8)}...`);
    } else {
      alert(`Connection failed: ${res.error}`);
    }
  };

  const handlePaymentSuccess = async (txHash: string) => {
    setPaymentModalOpen(false);
    if (pendingProviderKey) {
      const res = await p2pSubmitPaymentProof(pendingProviderKey, txHash, 'LLAMA_3_2_1B_INST_Q4_0');
      if (res.success) {
        alert(`Payment verified! Connected successfully to provider.`);
      } else {
        alert(`Failed to verify payment: ${res.error}`);
      }
    }
  };

  const saveConfig = async () => {
    if (!myListing.providerPublicKey) {
      // Auto-generate mock key for dev
      myListing.providerPublicKey = Array.from({ length: 64 }, () => Math.floor(Math.random() * 16).toString(16)).join('');
    }
    await saveMyListing(myListing);
    await addMarketplaceListing(myListing as MarketplaceListing);

    // Trigger background downloads for supported models
    if (myListing.supportedModels) {
      for (const modelId of myListing.supportedModels) {
        const modelInfo = registryModels.find(m => m.modelId === modelId);
        if (modelInfo) {
          // Fire and forget background setup
          downloadModel(modelInfo.modelId, modelInfo.expectedSize).catch(e => console.error('Background setup error:', e));
        }
      }
    }

    alert('Listing saved and published! Models will be set up in the background.');
    loadData();
  };

  const removeListing = async (publicKey: string) => {
    await removeMarketplaceListing(publicKey);
    loadData();
  };

  const statusPill = (status: string) => ({
    online: 'bg-emerald-500/15 text-emerald-500',
    checking: 'bg-amber-500/15 text-amber-500',
  } as Record<string, string>)[status] ?? 'bg-red-500/15 text-red-500';

  return (
    <div className="h-full overflow-y-auto ip-surface">
      <div className="max-w-6xl mx-auto p-4 sm:p-6 md:p-8">
        <div className="mb-6 md:mb-8">
          <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-ink-100 flex items-center gap-3">
            <Store className="text-brand2-500 shrink-0" size={30} />
            P2P AI Marketplace
          </h1>
          <p className="text-ink-400 mt-2 text-sm sm:text-base md:text-lg">
            Rent decentralized compute. Pay seamlessly with Intent Swap routing.
          </p>
        </div>

        <div className="flex gap-2 sm:gap-4 mb-6 md:mb-8 border-b border-ink-700/60 overflow-x-auto">
          <button
            onClick={() => setActiveTab('browse')}
            className={`px-3 sm:px-4 py-2 text-sm sm:text-base md:text-lg font-medium rounded-t-lg transition-colors whitespace-nowrap ${
              activeTab === 'browse' ? 'text-brand2-500 border-b-2 border-brand2-500' : 'text-ink-500 hover:text-ink-200'
            }`}
          >
            Browse Providers
          </button>
          <button
            onClick={() => setActiveTab('my-listing')}
            className={`px-3 sm:px-4 py-2 text-sm sm:text-base md:text-lg font-medium rounded-t-lg transition-colors whitespace-nowrap ${
              activeTab === 'my-listing' ? 'text-brand2-500 border-b-2 border-brand2-500' : 'text-ink-500 hover:text-ink-200'
            }`}
          >
            My Listing
          </button>
        </div>

        {activeTab === 'browse' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4 md:gap-6">
            {listings.map(listing => (
              <div key={listing.providerPublicKey} className="ip-card p-5 sm:p-6 hover:border-brand2-500/50 transition-all group flex flex-col">
                <div className="flex justify-between items-start mb-4 gap-2">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="p-3 bg-brand2-500/10 text-brand2-500 rounded-lg shrink-0">
                      <Globe size={22} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-lg sm:text-xl font-bold text-ink-100 truncate">{listing.name}</h3>
                      <p className="text-sm text-ink-500 ip-mono truncate">{listing.providerPublicKey.slice(0, 12)}...</p>
                    </div>
                  </div>
                  <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full shrink-0 ${statusPill(listing.status)}`}>
                    {listing.status === 'online' && <CheckCircle size={12} />}
                    {listing.status === 'checking' && <RefreshCw size={12} className="animate-spin" />}
                    {listing.status === 'offline' && <XCircle size={12} />}
                    {listing.status.toUpperCase()}
                  </div>
                </div>

                <p className="text-ink-300 mb-4 h-12 text-sm line-clamp-2">{listing.description}</p>

                <div className="grid grid-cols-2 gap-3 sm:gap-4 mb-6">
                  <div className="bg-ink-900/60 p-3 rounded-lg">
                    <div className="text-ink-500 text-xs mb-1 flex items-center gap-1"><Cpu size={12} /> CPU</div>
                    <div className="text-ink-100 text-sm font-medium truncate">{listing.specs.cpu}</div>
                  </div>
                  <div className="bg-ink-900/60 p-3 rounded-lg">
                    <div className="text-ink-500 text-xs mb-1 flex items-center gap-1"><MemoryStick size={12} /> RAM</div>
                    <div className="text-ink-100 text-sm font-medium">{listing.specs.ram} GB</div>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2 mb-6">
                  {listing.supportedModels.map(m => {
                    const rModel = registryModels.find(rm => rm.modelId === m);
                    const displayName = rModel ? rModel.name : m.replace('_INST_Q4_0', '');
                    return (
                      <span key={m} className="px-2 py-1 bg-ink-900/60 text-ink-300 text-xs rounded-md ip-mono" title={rModel?.addon}>
                        {displayName}
                      </span>
                    );
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-3 mt-auto pt-4 border-t border-ink-700/50">
                  <div>
                    <div className="text-xl sm:text-2xl font-bold text-ink-100 ip-tnum">{listing.pricePerRequest} <span className="text-sm text-brand2-500">{listing.expectedToken}</span></div>
                    <div className="text-xs text-ink-600">per inference</div>
                  </div>

                  <div className="flex gap-2">
                    <button onClick={() => pingPeer(listing.providerPublicKey)} className="ip-btn ip-btn-icon !p-2.5">
                      <RefreshCw size={18} className={listing.status === 'checking' ? 'animate-spin' : ''} />
                    </button>
                    <button
                      onClick={() => connectToProvider(listing.providerPublicKey)}
                      disabled={!seedPhrase}
                      className="ip-btn bg-brand2-600 hover:bg-brand2-500 text-white disabled:bg-ink-800 disabled:text-ink-600 disabled:cursor-not-allowed"
                    >
                      <Play size={16} />
                      {seedPhrase ? 'Use Node' : 'Connect Wallet'}
                    </button>
                  </div>
                </div>
              </div>
            ))}

            {listings.length === 0 && !loading && (
              <div className="col-span-full py-12 text-center border-2 border-dashed border-ink-700/60 rounded-xl">
                <Store className="mx-auto text-ink-600 mb-4" size={48} />
                <h3 className="text-xl text-ink-300 font-bold">No Providers Found</h3>
                <p className="text-ink-500">Go to "My Listing" to create the first provider on this network.</p>
              </div>
            )}
          </div>
        )}

        {activeTab === 'my-listing' && (
          <div className="max-w-3xl ip-card p-5 sm:p-6 md:p-8">
            <h2 className="text-xl sm:text-2xl font-bold text-ink-100 mb-6 flex items-center gap-3">
              <Settings className="text-brand2-500" />
              Configure Your P2P Node
            </h2>

            <div className="space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6">
                <div>
                  <label className="block text-sm font-medium text-ink-400 mb-2">Display Name</label>
                  <input
                    type="text"
                    value={myListing.name}
                    onChange={e => setMyListingState({ ...myListing, name: e.target.value })}
                    className="w-full bg-ink-950/60 border border-ink-700 rounded-lg px-4 py-3 text-ink-100 focus:outline-none focus:border-brand2-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-ink-400 mb-2">Wallet Address (For Payments)</label>
                  <input
                    type="text"
                    value={myListing.paymentWalletAddress}
                    onChange={e => setMyListingState({ ...myListing, paymentWalletAddress: e.target.value })}
                    placeholder="bitcoincash:q..."
                    className="w-full bg-ink-950/60 border border-ink-700 rounded-lg px-4 py-3 text-ink-100 focus:outline-none focus:border-brand2-500 ip-mono text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-ink-400 mb-2">Description</label>
                <textarea
                  value={myListing.description}
                  onChange={e => setMyListingState({ ...myListing, description: e.target.value })}
                  className="w-full bg-ink-950/60 border border-ink-700 rounded-lg px-4 py-3 text-ink-100 focus:outline-none focus:border-brand2-500"
                  rows={3}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-ink-400 mb-2">Supported Models</label>
                <div className="bg-ink-950/60 border border-ink-700 rounded-lg p-4 max-h-60 overflow-y-auto space-y-2">
                  {registryModels.map((model, idx) => {
                    const uniqueKey = `${model.registrySource}::${model.registryPath}::${idx}`;
                    return (
                      <label key={uniqueKey} className="flex items-center gap-3 cursor-pointer group">
                        <input
                          type="checkbox"
                          className="accent-brand2-500 rounded"
                          checked={myListing.supportedModels?.includes(model.modelId)}
                          onChange={(e) => {
                            const current = myListing.supportedModels || [];
                            if (e.target.checked) {
                              setMyListingState({ ...myListing, supportedModels: [...current, model.modelId] });
                            } else {
                              setMyListingState({ ...myListing, supportedModels: current.filter(id => id !== model.modelId) });
                            }
                          }}
                        />
                        <span className="text-ink-300 group-hover:text-ink-100 transition-colors flex-1 flex justify-between items-center text-sm gap-2 min-w-0">
                          <span className="truncate">{model.name}</span>
                          <span className="text-xs text-ink-500 bg-ink-900/60 px-2 py-0.5 rounded shrink-0">{model.addon}</span>
                        </span>
                      </label>
                    );
                  })}
                  {registryModels.length === 0 && (
                    <p className="text-ink-500 text-sm text-center">Loading registry models...</p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 p-4 sm:p-6 border border-ink-700/60 rounded-xl bg-ink-950/40">
                <div>
                  <label className="block text-sm font-medium text-ink-400 mb-2">Price Per Request</label>
                  <input
                    type="number"
                    step="0.01"
                    value={myListing.pricePerRequest}
                    onChange={e => setMyListingState({ ...myListing, pricePerRequest: parseFloat(e.target.value) })}
                    className="w-full bg-ink-900/60 border border-ink-700 rounded-lg px-4 py-3 text-ink-100 focus:outline-none focus:border-brand2-500"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-ink-400 mb-2">Expected Token</label>
                  <select
                    value={myListing.expectedToken}
                    onChange={e => setMyListingState({ ...myListing, expectedToken: e.target.value })}
                    className="w-full bg-ink-900/60 border border-ink-700 rounded-lg px-4 py-3 text-ink-100 focus:outline-none focus:border-brand2-500"
                  >
                    <option value="USDC">USDC</option>
                    <option value="USDT">USDT</option>
                    <option value="BCH">BCH</option>
                    <option value="SOL">SOL</option>
                  </select>
                </div>
                <div className="sm:col-span-2 text-sm text-ink-500">
                  Users can pay in ANY token they hold. Our Intent Protocol automatically routes their token into your Expected Token via cross-chain swaps.
                </div>
              </div>

              <div className="pt-6 border-t border-ink-700/60 flex flex-wrap justify-end gap-3 sm:gap-4">
                {myListing.providerPublicKey && (
                  <button
                    onClick={() => removeListing(myListing.providerPublicKey!)}
                    className="ip-btn ip-btn-danger !px-6 !py-3"
                  >
                    Unlist Node
                  </button>
                )}
                <button
                  onClick={saveConfig}
                  className="ip-btn bg-brand2-600 hover:bg-brand2-500 text-white !px-8 !py-3 shadow-glow-blue"
                >
                  Save &amp; Publish
                </button>
              </div>
            </div>
          </div>
        )}

        {/* X402 Payment Interceptor Modal */}
        {paymentChallenge && (
          <X402PaymentModal
            isOpen={paymentModalOpen}
            onClose={() => setPaymentModalOpen(false)}
            challenge={paymentChallenge}
            onSuccess={handlePaymentSuccess}
          />
        )}
      </div>
    </div>
  );
};
