import React from 'react';
import { NavLink } from 'react-router-dom';
import { MessageSquare, Settings, LayoutDashboard, Shuffle } from 'lucide-react';

const Sidebar: React.FC = () => {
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
        </ul>
      </nav>
      <div className="p-4 border-t border-gray-700">
        <NavLink to="/settings" className={({ isActive }) => `flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${isActive ? 'bg-gray-800 text-orange-500' : 'hover:bg-gray-800'}`}>
          <Settings size={20} />
          <span>Settings</span>
        </NavLink>
      </div>
    </aside>
  );
};

export default Sidebar;
