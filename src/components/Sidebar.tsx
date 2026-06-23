import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { MessageSquare, Settings, LayoutDashboard, Shuffle, Wallet, User, Brain, Store } from 'lucide-react';
import { useWDK } from '../context/WDKProvider';
import { WalletModals } from './wallet/WalletModals';

const Sidebar: React.FC = () => {
  const { isInitialized, seedPhrase, bchAddress, disconnect } = useWDK();
  const [isModalOpen, setIsModalOpen] = useState(false);

  const connected = !!seedPhrase && isInitialized;
  
  // Helper to format address
  const shortAddress = bchAddress ? `${bchAddress.slice(0, 10)}...${bchAddress.slice(-6)}` : '';

  return (
    <aside className="w-64 h-screen bg-gray-900 text-white flex flex-col transition-all duration-300">
      <div className="p-4 text-2xl font-bold border-b border-gray-700 flex items-center justify-between">
        Intents Protocol
      </div>
      <nav className="flex-1 overflow-y-auto mt-4">
        <ul className="space-y-2 px-2">
          <li>
            <NavLink to="/trade" className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-gray-800 text-orange-500' : 'hover:bg-gray-800'}`}>
              <Shuffle size={20} />
              <span>Trade Chat</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/models" className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-gray-800 text-orange-500' : 'hover:bg-gray-800'}`}>
              <Brain size={20} />
              <span>AI Models & Swarm</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/solvers" className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-gray-800 text-orange-500' : 'hover:bg-gray-800'}`}>
              <LayoutDashboard size={20} />
              <span>Solvers</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/history" className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-gray-800 text-orange-500' : 'hover:bg-gray-800'}`}>
              <MessageSquare size={20} />
              <span>History</span>
            </NavLink>
          </li>
          <li>
            <NavLink to="/marketplace" className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-gray-800 text-cyan-400' : 'hover:bg-gray-800'}`}>
              <Store size={20} />
              <span>Marketplace</span>
            </NavLink>
          </li>
        </ul>
      </nav>
      <div className="p-4 border-t border-gray-700 space-y-2">
        {connected ? (
          <NavLink to="/profile" className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-gray-800 text-orange-500' : 'hover:bg-gray-800'}`}>
            <User size={20} />
            <span>Profile ({shortAddress})</span>
          </NavLink>
        ) : (
          <button 
            onClick={() => setIsModalOpen(true)}
            className="w-full flex items-center gap-3 px-4 py-3 bg-orange-600 hover:bg-orange-500 rounded-lg transition-colors font-bold shadow-lg"
          >
            <Wallet size={20} />
            <span>Connect WDK</span>
          </button>
        )}
        
        <NavLink to="/settings" className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-gray-800 text-orange-500' : 'hover:bg-gray-800'}`}>
          <Settings size={20} />
          <span>Settings</span>
        </NavLink>
      </div>
      
      <WalletModals isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} />
    </aside>
  );
};

export default Sidebar;
