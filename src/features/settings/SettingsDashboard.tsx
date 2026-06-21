import React, { useState } from 'react';
import { useWDK } from '@/context/WDKProvider';
import { Key, Eye, EyeOff, ShieldAlert, Check } from 'lucide-react';

export const SettingsDashboard: React.FC = () => {
  const { hasStoredWallet, seedPhrase, unlockWallet } = useWDK();
  
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [revealedSeed, setRevealedSeed] = useState<string | null>(null);

  const handleReveal = async () => {
    setError('');
    
    // If the wallet is already active in memory, we could just show it.
    // However, for security, we force them to type the password again to reveal.
    if (!password) {
      setError('Please enter your encryption password.');
      return;
    }

    // Attempt to unlock from local storage to verify password
    const success = await unlockWallet(password);
    if (success && seedPhrase) {
      setRevealedSeed(seedPhrase);
      setPassword('');
    } else {
      setError('Invalid password.');
    }
  };

  const copyToClipboard = () => {
    if (revealedSeed) {
      navigator.clipboard.writeText(revealedSeed);
    }
  };

  return (
    <div className="flex flex-col h-full bg-gray-950 text-white p-8 overflow-y-auto">
      <div className="max-w-3xl">
        <h1 className="text-3xl font-bold mb-2">Settings</h1>
        <p className="text-gray-400 mb-8">Manage your local wallet encryption and preferences.</p>

        {/* Security Section */}
        <section className="bg-gray-900 border border-gray-800 rounded-2xl p-6">
          <div className="flex items-center gap-3 mb-6">
            <div className="p-3 bg-orange-600/20 text-orange-500 rounded-xl">
              <ShieldAlert size={24} />
            </div>
            <div>
              <h2 className="text-xl font-bold">Wallet Security</h2>
              <p className="text-sm text-gray-400">View or backup your local WDK seed phrase</p>
            </div>
          </div>

          {!hasStoredWallet ? (
            <div className="bg-gray-950 p-6 rounded-xl border border-gray-800 text-center">
              <p className="text-gray-400">No local WDK wallet is currently encrypted in storage.</p>
              <p className="text-sm text-gray-500 mt-2">Connect your wallet from the sidebar to create one.</p>
            </div>
          ) : revealedSeed ? (
            <div className="space-y-4">
              <div className="bg-gray-950 p-6 rounded-xl border border-orange-500/30 relative group">
                <p className="font-mono text-lg text-white text-center leading-relaxed">
                  {revealedSeed}
                </p>
                <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={copyToClipboard}
                    className="bg-gray-800 hover:bg-gray-700 p-2 rounded-lg text-gray-400 hover:text-white transition-colors"
                    title="Copy to clipboard"
                  >
                    Copy
                  </button>
                </div>
              </div>
              <div className="flex justify-between items-center">
                <p className="text-sm text-orange-500 flex items-center gap-2">
                  <ShieldAlert size={16} />
                  Never share this phrase with anyone!
                </p>
                <button 
                  onClick={() => setRevealedSeed(null)}
                  className="px-4 py-2 bg-gray-800 hover:bg-gray-700 rounded-lg text-sm transition-colors"
                >
                  Hide Seed Phrase
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4 max-w-md">
              <p className="text-sm text-gray-400">Enter your local encryption password to reveal your seed phrase.</p>
              <div className="flex gap-3">
                <input 
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleReveal()}
                  placeholder="Encryption password..."
                  className="flex-1 bg-gray-950 border border-gray-800 rounded-lg px-4 py-2 focus:outline-none focus:border-orange-500 transition-colors"
                />
                <button 
                  onClick={handleReveal}
                  className="px-6 py-2 bg-orange-600 hover:bg-orange-500 font-bold rounded-lg transition-colors flex items-center gap-2"
                >
                  <Eye size={18} />
                  Reveal
                </button>
              </div>
              {error && <p className="text-sm text-red-500 mt-2">{error}</p>}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
