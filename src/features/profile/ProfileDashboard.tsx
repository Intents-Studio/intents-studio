import React, { useEffect, useState } from 'react';
import { useWDK } from '@/context/WDKProvider';
import { Copy, Wallet, LogOut, CheckCircle2, AlertCircle, Cpu } from 'lucide-react';
import { getSystemSpecs } from '@/lib/qvac-client';
import type { SystemSpecs } from '@/lib/qvac-client';

export const ProfileDashboard: React.FC = () => {
    const {
        isInitialized,
        evmAddress,
        solanaAddress,
        btcAddress,
        bchAddress,
        bchNetwork,
        disconnect,
        setBchNetwork
    } = useWDK();

    const [copied, setCopied] = useState<string | null>(null);
    const [systemSpecs, setSystemSpecs] = useState<SystemSpecs | null>(null);

    useEffect(() => {
        getSystemSpecs().then(setSystemSpecs).catch(console.error);
    }, []);

    const handleCopy = (text: string | null) => {
        if (!text) return;
        navigator.clipboard.writeText(text);
        setCopied(text);
        setTimeout(() => setCopied(null), 2000);
    };

    if (!isInitialized) {
        return (
            <div className="p-8 h-full flex flex-col items-center justify-center ip-surface text-center">
                <AlertCircle size={48} className="text-ink-600 mb-4" />
                <h2 className="text-2xl font-bold text-ink-300">No Wallet Connected</h2>
                <p className="text-ink-500 mt-2">Connect your WDK wallet from the sidebar to view your profile.</p>
            </div>
        );
    }

    const addresses = [
        { name: 'Bitcoin Cash (BCH)', address: bchAddress, icon: 'BCH' },
        { name: 'Solana (SOL)', address: solanaAddress, icon: 'SOL' },
        { name: 'EVM (ETH/BSC/Base)', address: evmAddress, icon: 'EVM' },
        { name: 'Bitcoin (BTC)', address: btcAddress, icon: 'BTC' }
    ];

    return (
        <div className="p-4 sm:p-6 md:p-8 h-full overflow-y-auto ip-surface">
            <div className="max-w-4xl mx-auto">
                <div className="flex flex-wrap items-center justify-between gap-4 mb-6 md:mb-8">
                    <h1 className="text-2xl sm:text-3xl font-bold flex items-center gap-3 text-ink-100">
                        <Wallet className="text-brand-500" size={28} />
                        Wallet Profile
                    </h1>
                    <button
                        onClick={disconnect}
                        className="ip-btn ip-btn-danger !py-2 !px-4"
                    >
                        <LogOut size={16} />
                        Disconnect
                    </button>
                </div>

                {systemSpecs && (
                    <div className="ip-card p-5 sm:p-6 mb-6 md:mb-8">
                        <h2 className="text-lg sm:text-xl font-bold text-ink-300 mb-5 sm:mb-6 flex items-center gap-2">
                            <Cpu className="text-brand2-500" />
                            Local Device Specifications
                        </h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4">
                            <div className="bg-ink-900/60 p-4 rounded-xl border border-ink-700/50">
                                <div className="text-sm text-ink-500 font-medium mb-1">CPU Cores</div>
                                <div className="ip-mono text-lg text-ink-100">{systemSpecs.cpus}</div>
                            </div>
                            <div className="bg-ink-900/60 p-4 rounded-xl border border-ink-700/50">
                                <div className="text-sm text-ink-500 font-medium mb-1">Architecture</div>
                                <div className="ip-mono text-lg text-ink-100">{systemSpecs.arch}</div>
                            </div>
                            <div className="bg-ink-900/60 p-4 rounded-xl border border-ink-700/50">
                                <div className="text-sm text-ink-500 font-medium mb-1">Total RAM</div>
                                <div className="ip-mono text-lg text-ink-100">{systemSpecs.totalMemoryGB} GB</div>
                            </div>
                            <div className="bg-ink-900/60 p-4 rounded-xl border border-ink-700/50">
                                <div className="text-sm text-ink-500 font-medium mb-1">Free RAM</div>
                                <div className="ip-mono text-lg text-ink-100">{systemSpecs.freeMemoryGB} GB</div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="ip-card p-5 sm:p-6 mb-6 md:mb-8">
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-5 sm:mb-6">
                        <h2 className="text-lg sm:text-xl font-bold text-ink-300">Network Addresses</h2>
                        <div className="flex bg-ink-900/60 rounded-lg p-1">
                            <button
                                onClick={() => setBchNetwork('mainnet')}
                                className={`px-3 sm:px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${bchNetwork === 'mainnet' ? 'bg-brand-500 text-white' : 'text-ink-500 hover:text-ink-200'}`}
                            >
                                Mainnet
                            </button>
                            <button
                                onClick={() => setBchNetwork('chipnet')}
                                className={`px-3 sm:px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${bchNetwork === 'chipnet' ? 'bg-brand-500 text-white' : 'text-ink-500 hover:text-ink-200'}`}
                            >
                                Chipnet
                            </button>
                        </div>
                    </div>

                    <div className="space-y-3 sm:space-y-4">
                        {addresses.map((item, idx) => (
                            <div key={idx} className="bg-ink-900/60 p-4 rounded-xl border border-ink-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex items-center gap-3 min-w-0">
                                    <div className="w-10 h-10 bg-ink-800 rounded-full flex items-center justify-center font-bold text-ink-400 text-xs border border-ink-700 shrink-0">
                                        {item.icon}
                                    </div>
                                    <div className="min-w-0">
                                        <div className="text-sm text-ink-500 font-medium mb-1">{item.name}</div>
                                        <div className="ip-mono text-sm text-ink-200 break-all">
                                            {item.address || 'Not Available'}
                                        </div>
                                    </div>
                                </div>
                                {item.address && (
                                    <button
                                        onClick={() => handleCopy(item.address)}
                                        className="p-2 hover:bg-ink-800 rounded-lg transition-colors shrink-0 self-end sm:self-auto text-ink-500 hover:text-ink-100"
                                        title="Copy Address"
                                    >
                                        {copied === item.address ? <CheckCircle2 size={20} className="text-emerald-500" /> : <Copy size={20} />}
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>

                <div className="bg-brand-100 border border-brand-300 dark:bg-brand-900/10 dark:border-brand-500/20 rounded-2xl p-5 sm:p-6">
                    <h3 className="text-brand-700 dark:text-brand-400 font-bold mb-2 flex items-center gap-2">
                        <AlertCircle size={18} />
                        Local Storage Note
                    </h3>
                    <p className="text-ink-500 text-sm">
                        Your WDK wallet seed is securely encrypted using AES-GCM and stored locally in your browser/desktop cache.
                        It never leaves your device. Always remember your unlock password.
                    </p>
                </div>
            </div>
        </div>
    );
};
