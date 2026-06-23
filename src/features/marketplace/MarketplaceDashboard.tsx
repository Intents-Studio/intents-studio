import React, { useEffect, useState } from 'react';
import { Bot, Cpu, MemoryStick, Play, CheckCircle, RefreshCw, XCircle, Settings, Store, Lock, Globe } from 'lucide-react';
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
      myListing.providerPublicKey = Array.from({length: 64}, () => Math.floor(Math.random()*16).toString(16)).join('');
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

  return (
    <div className="h-full bg-gray-950 flex flex-col p-8 overflow-y-auto">
      <div className="flex justify-between items-end mb-8">
        <div>
          <h1 className="text-4xl font-bold text-white flex items-center gap-3">
            <Store className="text-cyan-400" size={36} />
            P2P AI Marketplace
          </h1>
          <p className="text-gray-400 mt-2 text-lg">
            Rent decentralized compute. Pay seamlessly with Intent Swap routing.
          </p>
        </div>
      </div>

      <div className="flex gap-4 mb-8 border-b border-gray-800 pb-2">
        <button
          onClick={() => setActiveTab('browse')}
          className={`px-4 py-2 text-lg font-medium rounded-t-lg transition-colors ${
            activeTab === 'browse' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-gray-400 hover:text-white'
          }`}
        >
          Browse Providers
        </button>
        <button
          onClick={() => setActiveTab('my-listing')}
          className={`px-4 py-2 text-lg font-medium rounded-t-lg transition-colors ${
            activeTab === 'my-listing' ? 'text-cyan-400 border-b-2 border-cyan-400' : 'text-gray-400 hover:text-white'
          }`}
        >
          My Listing
        </button>
      </div>

      {activeTab === 'browse' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {listings.map(listing => (
            <div key={listing.providerPublicKey} className="bg-gray-900 border border-gray-800 rounded-xl p-6 hover:border-cyan-500/50 transition-all group">
              <div className="flex justify-between items-start mb-4">
                <div className="flex items-center gap-3">
                  <div className="p-3 bg-cyan-500/10 text-cyan-400 rounded-lg">
                    <Globe size={24} />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">{listing.name}</h3>
                    <p className="text-sm text-gray-400 font-mono">{listing.providerPublicKey.slice(0,12)}...</p>
                  </div>
                </div>
                <div className={`flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${
                  listing.status === 'online' ? 'bg-green-500/20 text-green-400' :
                  listing.status === 'checking' ? 'bg-yellow-500/20 text-yellow-400' : 'bg-red-500/20 text-red-400'
                }`}>
                  {listing.status === 'online' && <CheckCircle size={12} />}
                  {listing.status === 'checking' && <RefreshCw size={12} className="animate-spin" />}
                  {listing.status === 'offline' && <XCircle size={12} />}
                  {listing.status.toUpperCase()}
                </div>
              </div>

              <p className="text-gray-300 mb-4 h-12 text-sm line-clamp-2">{listing.description}</p>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-800 p-3 rounded-lg">
                  <div className="text-gray-400 text-xs mb-1 flex items-center gap-1"><Cpu size={12}/> CPU</div>
                  <div className="text-white text-sm font-medium">{listing.specs.cpu}</div>
                </div>
                <div className="bg-gray-800 p-3 rounded-lg">
                  <div className="text-gray-400 text-xs mb-1 flex items-center gap-1"><MemoryStick size={12}/> RAM</div>
                  <div className="text-white text-sm font-medium">{listing.specs.ram} GB</div>
                </div>
              </div>

              <div className="flex flex-wrap gap-2 mb-6">
                {listing.supportedModels.map(m => {
                  const rModel = registryModels.find(rm => rm.modelId === m);
                  const displayName = rModel ? rModel.name : m.replace('_INST_Q4_0', '');
                  return (
                    <span key={m} className="px-2 py-1 bg-gray-800 text-gray-300 text-xs rounded-md font-mono" title={rModel?.addon}>
                      {displayName}
                    </span>
                  );
                })}
              </div>

              <div className="flex items-center justify-between mt-auto pt-4 border-t border-gray-800">
                <div>
                  <div className="text-2xl font-bold text-white">{listing.pricePerRequest} <span className="text-sm text-cyan-400">{listing.expectedToken}</span></div>
                  <div className="text-xs text-gray-500">per inference</div>
                </div>
                
                <div className="flex gap-2">
                  <button onClick={() => pingPeer(listing.providerPublicKey)} className="p-2 bg-gray-800 hover:bg-gray-700 text-gray-300 rounded-lg transition-colors">
                    <RefreshCw size={20} className={listing.status === 'checking' ? 'animate-spin' : ''} />
                  </button>
                  <button 
                    onClick={() => connectToProvider(listing.providerPublicKey)}
                    disabled={!seedPhrase}
                    className="flex items-center gap-2 px-4 py-2 bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-800 disabled:text-gray-500 text-white font-bold rounded-lg transition-colors"
                  >
                    <Play size={18} />
                    {seedPhrase ? 'Use Node' : 'Connect Wallet'}
                  </button>
                </div>
              </div>
            </div>
          ))}

          {listings.length === 0 && !loading && (
            <div className="col-span-full py-12 text-center border-2 border-dashed border-gray-800 rounded-xl">
              <Store className="mx-auto text-gray-600 mb-4" size={48} />
              <h3 className="text-xl text-gray-400 font-bold">No Providers Found</h3>
              <p className="text-gray-500">Go to "My Listing" to create the first provider on this network.</p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'my-listing' && (
        <div className="max-w-3xl bg-gray-900 border border-gray-800 rounded-xl p-8">
          <h2 className="text-2xl font-bold text-white mb-6 flex items-center gap-3">
            <Settings className="text-cyan-400" />
            Configure Your P2P Node
          </h2>
          
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-6">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Display Name</label>
                <input 
                  type="text" 
                  value={myListing.name}
                  onChange={e => setMyListingState({...myListing, name: e.target.value})}
                  className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Wallet Address (For Payments)</label>
                <input 
                  type="text" 
                  value={myListing.paymentWalletAddress}
                  onChange={e => setMyListingState({...myListing, paymentWalletAddress: e.target.value})}
                  placeholder="bitcoincash:q..."
                  className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500 font-mono text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Description</label>
              <textarea 
                value={myListing.description}
                onChange={e => setMyListingState({...myListing, description: e.target.value})}
                className="w-full bg-gray-950 border border-gray-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500"
                rows={3}
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-400 mb-2">Supported Models</label>
              <div className="bg-gray-950 border border-gray-800 rounded-lg p-4 max-h-60 overflow-y-auto space-y-2">
                {registryModels.map((model, idx) => {
                  const uniqueKey = `${model.registrySource}::${model.registryPath}::${idx}`;
                  return (
                    <label key={uniqueKey} className="flex items-center gap-3 cursor-pointer group">
                      <input 
                        type="checkbox"
                        className="form-checkbox bg-gray-900 border-gray-700 text-cyan-500 rounded focus:ring-cyan-500 focus:ring-offset-gray-950"
                        checked={myListing.supportedModels?.includes(model.modelId)}
                        onChange={(e) => {
                          const current = myListing.supportedModels || [];
                          if (e.target.checked) {
                            setMyListingState({...myListing, supportedModels: [...current, model.modelId]});
                          } else {
                            setMyListingState({...myListing, supportedModels: current.filter(id => id !== model.modelId)});
                          }
                        }}
                      />
                      <span className="text-gray-300 group-hover:text-white transition-colors flex-1 flex justify-between items-center text-sm">
                        <span>{model.name}</span>
                        <span className="text-xs text-gray-500 bg-gray-800 px-2 py-0.5 rounded">{model.addon}</span>
                      </span>
                    </label>
                  );
                })}
                {registryModels.length === 0 && (
                  <p className="text-gray-500 text-sm text-center">Loading registry models...</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 p-6 border border-gray-800 rounded-xl bg-gray-950/50">
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Price Per Request</label>
                <input 
                  type="number" 
                  step="0.01"
                  value={myListing.pricePerRequest}
                  onChange={e => setMyListingState({...myListing, pricePerRequest: parseFloat(e.target.value)})}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-400 mb-2">Expected Token</label>
                <select 
                  value={myListing.expectedToken}
                  onChange={e => setMyListingState({...myListing, expectedToken: e.target.value})}
                  className="w-full bg-gray-900 border border-gray-800 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-cyan-500"
                >
                  <option value="USDC">USDC</option>
                  <option value="USDT">USDT</option>
                  <option value="BCH">BCH</option>
                  <option value="SOL">SOL</option>
                </select>
              </div>
              <div className="col-span-2 text-sm text-gray-500">
                Users can pay in ANY token they hold. Our Intent Protocol automatically routes their token into your Expected Token via cross-chain swaps.
              </div>
            </div>

            <div className="pt-6 border-t border-gray-800 flex justify-end gap-4">
              {myListing.providerPublicKey && (
                <button 
                  onClick={() => removeListing(myListing.providerPublicKey!)}
                  className="px-6 py-3 bg-red-500/10 text-red-500 hover:bg-red-500/20 font-bold rounded-lg transition-colors"
                >
                  Unlist Node
                </button>
              )}
              <button 
                onClick={saveConfig}
                className="px-8 py-3 bg-cyan-600 hover:bg-cyan-500 text-white font-bold rounded-lg transition-colors shadow-[0_0_20px_rgba(8,145,178,0.4)]"
              >
                Save & Publish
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
  );
};
