import React, { useState } from 'react';
import { X, Lock, ArrowRight, Activity, Wallet } from 'lucide-react';
import { useBCHSwap } from '../../context/BCHSwapContext';

interface X402Challenge {
  amount: number;
  token: string;
  walletAddress: string;
  protocolFeePercent: number;
  treasuryAddress: string;
}

interface X402PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  challenge: X402Challenge;
  onSuccess: (txHash: string) => void;
}

export const X402PaymentModal: React.FC<X402PaymentModalProps> = ({ isOpen, onClose, challenge, onSuccess }) => {
  const { executeX402Payment, isLoading, swapStep } = useBCHSwap();
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const protocolFee = challenge.amount * (challenge.protocolFeePercent / 100);
  const totalAmount = challenge.amount + protocolFee;

  const handlePay = async () => {
    setError(null);
    try {
      const { txHash } = await executeX402Payment(
        challenge.walletAddress,
        challenge.amount,
        challenge.token,
        challenge.protocolFeePercent,
        challenge.treasuryAddress
      );
      onSuccess(txHash);
    } catch (e: any) {
      setError(e.message);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/80 flex items-center justify-center z-50 backdrop-blur-sm p-4">
      <div className="bg-gray-900 border border-gray-800 rounded-2xl w-full max-w-md overflow-hidden shadow-2xl relative">
        <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-purple-500 via-cyan-500 to-purple-500" />
        
        <div className="p-6 border-b border-gray-800 flex justify-between items-center bg-gray-950">
          <div className="flex items-center gap-3">
            <div className="bg-purple-500/10 p-2 rounded-lg text-purple-400">
              <Lock size={24} />
            </div>
            <h2 className="text-xl font-bold text-white">402 Payment Required</h2>
          </div>
          <button onClick={onClose} disabled={isLoading} className="text-gray-400 hover:text-white transition-colors p-2 disabled:opacity-50">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <p className="text-gray-300 text-sm">
            This P2P AI Node requires payment per inference. Our Intent Swap Protocol will automatically route the payment to the provider in their expected token.
          </p>

          <div className="bg-gray-950 border border-gray-800 rounded-xl p-5 space-y-4">
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-400">Provider Request:</span>
              <span className="font-medium text-white">{challenge.amount} {challenge.token}</span>
            </div>
            <div className="flex justify-between items-center text-sm">
              <span className="text-gray-400 flex items-center gap-1">
                Protocol Fee ({challenge.protocolFeePercent}%):
              </span>
              <span className="font-medium text-gray-300">{protocolFee.toFixed(4)} {challenge.token}</span>
            </div>
            <div className="pt-4 border-t border-gray-800 flex justify-between items-center">
              <span className="font-bold text-gray-300">Total:</span>
              <span className="text-2xl font-bold text-cyan-400">{totalAmount.toFixed(4)} {challenge.token}</span>
            </div>
          </div>

          <div className="bg-cyan-500/10 border border-cyan-500/20 rounded-xl p-4 flex items-start gap-3">
            <Wallet className="text-cyan-400 shrink-0 mt-1" size={20} />
            <p className="text-sm text-cyan-200/80">
              You can pay using <strong className="text-cyan-400">ANY token</strong> in your wallet. The protocol will automatically swap it to {challenge.token} for the provider.
            </p>
          </div>

          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/20 text-red-400 text-sm rounded-lg">
              {error}
            </div>
          )}

          <div className="pt-2">
            <button
              onClick={handlePay}
              disabled={isLoading}
              className="w-full bg-cyan-600 hover:bg-cyan-500 disabled:bg-gray-800 disabled:text-gray-500 text-white font-bold py-4 rounded-xl transition-colors shadow-lg shadow-cyan-900/50 flex justify-center items-center gap-2"
            >
              {isLoading ? (
                <>
                  <Activity className="animate-spin" size={20} />
                  <span>{swapStep || 'Processing...'}</span>
                </>
              ) : (
                <>
                  <span>Pay & Connect</span>
                  <ArrowRight size={20} />
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
