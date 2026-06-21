import React, { useState } from 'react';
import { useWDK } from '../../context/WDKProvider';
import { Key, Lock, Plus, FileDown, AlertCircle, Eye } from 'lucide-react';

interface WalletModalsProps {
  isOpen: boolean;
  onClose: () => void;
}

type ModalState = 'select' | 'unlock' | 'create' | 'import';

export const WalletModals: React.FC<WalletModalsProps> = ({ isOpen, onClose }) => {
  const { hasStoredWallet, unlockWallet, createWallet, importWallet, saveWallet, error } = useWDK();

  const [modalState, setModalState] = useState<ModalState>(hasStoredWallet ? 'unlock' : 'select');
  const [password, setPassword] = useState('');
  const [seedPhrase, setSeedPhrase] = useState('');
  const [generatedSeed, setGeneratedSeed] = useState('');
  const [showSeed, setShowSeed] = useState(false);
  const [localError, setLocalError] = useState('');

  // Reset state when opening
  React.useEffect(() => {
    if (isOpen) {
      setModalState(hasStoredWallet ? 'unlock' : 'select');
      setPassword('');
      setSeedPhrase('');
      setLocalError('');
      setGeneratedSeed('');
      setShowSeed(false);
    }
  }, [isOpen, hasStoredWallet]);

  if (!isOpen) return null;

  const handleUnlock = async () => {
    setLocalError('');
    if (!password) {
      setLocalError('Password is required');
      return;
    }
    const success = await unlockWallet(password);
    if (success) {
      onClose();
    } else {
      setLocalError('Invalid password or corrupted wallet');
    }
  };

  const handleImport = async () => {
    setLocalError('');
    if (!seedPhrase || !password) {
      setLocalError('Seed phrase and new password are required');
      return;
    }
    try {
      await importWallet(seedPhrase);
      await saveWallet(password); // Encrypt and store it immediately
      onClose();
    } catch (e: any) {
      setLocalError(e.message || 'Failed to import wallet');
    }
  };

  const handleCreateStep1 = async () => {
    setLocalError('');
    try {
      const phrase = await createWallet();
      setGeneratedSeed(phrase);
      setModalState('create'); // Show step 2 (password & backup)
    } catch (e: any) {
      setLocalError('Failed to generate seed phrase');
    }
  };

  const handleCreateStep2 = async () => {
    setLocalError('');
    if (!password) {
      setLocalError('You must set a password to encrypt your wallet');
      return;
    }
    try {
      await saveWallet(password);
      onClose();
    } catch (e: any) {
      setLocalError('Failed to encrypt wallet');
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-700 rounded-2xl w-full max-w-md shadow-2xl overflow-hidden relative">

        {/* Close Button */}
        <button onClick={onClose} className="absolute top-4 right-4 text-gray-400 hover:text-white">
          ✕
        </button>

        <div className="p-8">
          {/* Header */}
          <div className="flex justify-center mb-6">
            <div className="w-16 h-16 bg-orange-600/20 rounded-2xl flex items-center justify-center text-orange-500">
              {modalState === 'unlock' ? <Lock size={32} /> : <Key size={32} />}
            </div>
          </div>

          <h2 className="text-2xl font-bold text-white text-center mb-2">
            {modalState === 'unlock' && 'Unlock Wallet'}
            {modalState === 'select' && 'Connect WDK Wallet'}
            {modalState === 'create' && 'Secure Your Wallet'}
            {modalState === 'import' && 'Import Seed Phrase'}
          </h2>

          <p className="text-gray-400 text-center mb-8 text-sm">
            {modalState === 'unlock' && 'Enter your password to decrypt your session.'}
            {modalState === 'select' && 'Create a new local wallet or import an existing one.'}
            {modalState === 'create' && 'Store this phrase safely. Set a password to encrypt it locally.'}
            {modalState === 'import' && 'Enter your 12 or 24-word seed phrase.'}
          </p>

          {(error || localError) && (
            <div className="mb-6 p-3 bg-red-900/30 border border-red-800 rounded-lg flex items-start gap-3 text-red-400 text-sm">
              <AlertCircle size={18} className="shrink-0 mt-0.5" />
              <span>{localError || error}</span>
            </div>
          )}

          {/* STATES */}
          {modalState === 'select' && (
            <div className="space-y-4">
              <button
                onClick={handleCreateStep1}
                className="w-full flex items-center gap-4 p-4 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-xl transition-colors text-left"
              >
                <div className="bg-orange-600/20 p-2 rounded-lg text-orange-500">
                  <Plus size={24} />
                </div>
                <div>
                  <h3 className="text-white font-bold">Create New Wallet</h3>
                  <p className="text-gray-400 text-sm">Generate a fresh WDK seed phrase</p>
                </div>
              </button>

              <button
                onClick={() => setModalState('import')}
                className="w-full flex items-center gap-4 p-4 bg-gray-800 hover:bg-gray-700 border border-gray-700 rounded-xl transition-colors text-left"
              >
                <div className="bg-emerald-600/20 p-2 rounded-lg text-emerald-500">
                  <FileDown size={24} />
                </div>
                <div>
                  <h3 className="text-white font-bold">Import Existing</h3>
                  <p className="text-gray-400 text-sm">Use an existing 12/24 word seed phrase</p>
                </div>
              </button>
            </div>
          )}

          {modalState === 'unlock' && (
            <div className="space-y-4">
              <div>
                <label className="block text-gray-400 text-sm mb-2">Local Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleUnlock()}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500 transition-colors"
                  placeholder="Enter your encryption password"
                />
              </div>
              <button
                onClick={handleUnlock}
                className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 rounded-lg transition-colors"
              >
                Unlock Wallet
              </button>
              <button
                onClick={() => {
                  if (confirm('Are you sure? This will delete your local encrypted vault. You will need your seed phrase to restore it.')) {
                    localStorage.removeItem('bch-intents-encrypted-wallet');
                    setModalState('select');
                  }
                }}
                className="w-full text-red-500 hover:text-red-400 text-sm font-medium mt-4 transition-colors"
              >
                Reset / Delete Local Vault
              </button>
            </div>
          )}

          {modalState === 'import' && (
            <div className="space-y-4">
              <div>
                <label className="block text-gray-400 text-sm mb-2">Seed Phrase</label>
                <textarea
                  value={seedPhrase}
                  onChange={(e) => setSeedPhrase(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500 transition-colors resize-none h-24"
                  placeholder="apple logic network..."
                />
              </div>
              <div>
                <label className="block text-gray-400 text-sm mb-2">Set Local Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500 transition-colors"
                  placeholder="Create a strong password"
                />
              </div>
              <button
                onClick={handleImport}
                className="w-full bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-lg transition-colors mt-2"
              >
                Import & Encrypt
              </button>
              <button onClick={() => setModalState('select')} className="w-full text-gray-400 hover:text-white text-sm">
                Back
              </button>
            </div>
          )}

          {modalState === 'create' && (
            <div className="space-y-4">
              <div className="bg-gray-950 border border-gray-700 rounded-lg p-4 relative">
                <p className={`font-mono text-center text-sm ${showSeed ? 'text-white' : 'text-transparent select-none blur-sm'}`}>
                  {generatedSeed}
                </p>
                <button
                  onClick={() => setShowSeed(!showSeed)}
                  className="absolute inset-0 flex items-center justify-center w-full h-full text-gray-400 hover:text-white transition-colors"
                >
                  {!showSeed && (
                    <div className="flex items-center gap-2 bg-gray-900 px-4 py-2 rounded-full shadow-lg">
                      <Eye size={16} />
                      <span className="text-sm font-bold">Click to Reveal</span>
                    </div>
                  )}
                </button>
              </div>
              <div className="pt-4 border-t border-gray-800">
                <label className="block text-gray-400 text-sm mb-2">Set Local Password</label>
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleCreateStep2()}
                  className="w-full bg-gray-950 border border-gray-700 rounded-lg px-4 py-3 text-white focus:outline-none focus:border-orange-500 transition-colors"
                  placeholder="Create a strong password"
                />
              </div>
              <button
                onClick={handleCreateStep2}
                className="w-full bg-orange-600 hover:bg-orange-500 text-white font-bold py-3 rounded-lg transition-colors mt-2"
              >
                Encrypt & Save Wallet
              </button>
            </div>
          )}

        </div>
      </div>
    </div>
  );
};
