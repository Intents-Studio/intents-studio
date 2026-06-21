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
            <div className="p-8 text-white h-full flex flex-col items-center justify-center">
                <AlertCircle size={48} className="text-gray-500 mb-4" />
                <h2 className="text-2xl font-bold text-gray-400">No Wallet Connected</h2>
                <p className="text-gray-500 mt-2">Connect your WDK wallet from the sidebar to view your profile.</p>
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
        <div className="p-8 text-white h-full overflow-y-auto">
            <div className="max-w-4xl mx-auto">
                <div className="flex items-center justify-between mb-8">
                    <h1 className="text-3xl font-bold flex items-center gap-3">
                        <Wallet className="text-orange-500" size={32} />
                        Wallet Profile
                    </h1>
                    <button 
                        onClick={disconnect}
                        className="flex items-center gap-2 bg-red-600/20 hover:bg-red-600/40 text-red-500 px-4 py-2 rounded-lg transition-colors font-bold"
                    >
                        <LogOut size={18} />
                        Disconnect
                    </button>
                </div>

                {systemSpecs && (
                    <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-8 shadow-xl">
                        <h2 className="text-xl font-bold text-gray-300 mb-6 flex items-center gap-2">
                            <Cpu className="text-blue-500" />
                            Local Device Specifications
                        </h2>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                            <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700/50">
                                <div className="text-sm text-gray-400 font-medium mb-1">CPU Cores</div>
                                <div className="font-mono text-lg text-white">{systemSpecs.cpus}</div>
                            </div>
                            <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700/50">
                                <div className="text-sm text-gray-400 font-medium mb-1">Architecture</div>
                                <div className="font-mono text-lg text-white">{systemSpecs.arch}</div>
                            </div>
                            <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700/50">
                                <div className="text-sm text-gray-400 font-medium mb-1">Total RAM</div>
                                <div className="font-mono text-lg text-white">{systemSpecs.totalMemoryGB} GB</div>
                            </div>
                            <div className="bg-gray-800/50 p-4 rounded-xl border border-gray-700/50">
                                <div className="text-sm text-gray-400 font-medium mb-1">Free RAM</div>
                                <div className="font-mono text-lg text-white">{systemSpecs.freeMemoryGB} GB</div>
                            </div>
                        </div>
                    </div>
                )}

                <div className="bg-gray-900 border border-gray-800 rounded-2xl p-6 mb-8 shadow-xl">
                    <div className="flex items-center justify-between mb-6">
                        <h2 className="text-xl font-bold text-gray-300">Network Addresses</h2>
                        <div className="flex bg-gray-800 rounded-lg p-1">
                            <button 
                                onClick={() => setBchNetwork('mainnet')}
                                className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${bchNetwork === 'mainnet' ? 'bg-orange-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}
                            >
                                Mainnet
                            </button>
                            <button 
                                onClick={() => setBchNetwork('chipnet')}
                                className={`px-4 py-1.5 rounded-md text-sm font-bold transition-colors ${bchNetwork === 'chipnet' ? 'bg-orange-500 text-white' : 'text-gray-400 hover:text-gray-200'}`}
                            >
                                Chipnet
                            </button>
                        </div>
                    </div>

                    <div className="space-y-4">
                        {addresses.map((item, idx) => (
                            <div key={idx} className="bg-gray-800/50 p-4 rounded-xl border border-gray-700/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                                <div className="flex items-center gap-3">
                                    <div className="w-10 h-10 bg-gray-800 rounded-full flex items-center justify-center font-bold text-gray-400 text-xs border border-gray-700">
                                        {item.icon}
                                    </div>
                                    <div>
                                        <div className="text-sm text-gray-400 font-medium mb-1">{item.name}</div>
                                        <div className="font-mono text-sm text-gray-200 break-all">
                                            {item.address || 'Not Available'}
                                        </div>
                                    </div>
                                </div>
                                {item.address && (
                                    <button 
                                        onClick={() => handleCopy(item.address)}
                                        className="p-2 hover:bg-gray-700 rounded-lg transition-colors shrink-0 self-end sm:self-auto text-gray-400 hover:text-white"
                                        title="Copy Address"
                                    >
                                        {copied === item.address ? <CheckCircle2 size={20} className="text-emerald-500" /> : <Copy size={20} />}
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                </div>
                
                <div className="bg-orange-900/10 border border-orange-500/20 rounded-2xl p-6">
                    <h3 className="text-orange-500 font-bold mb-2 flex items-center gap-2">
                        <AlertCircle size={18} />
                        Local Storage Note
                    </h3>
                    <p className="text-gray-400 text-sm">
                        Your WDK wallet seed is securely encrypted using AES-GCM and stored locally in your browser/desktop cache. 
                        It never leaves your device. Always remember your unlock password.
                    </p>
                </div>
            </div>
        </div>
    );
};

