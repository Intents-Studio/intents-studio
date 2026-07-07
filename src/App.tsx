import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import { ChatFeed } from './features/chat/ChatFeed';
import { SolversDashboard } from './features/solvers/SolversDashboard';
import { ProfileDashboard } from './features/profile/ProfileDashboard';

import { ModelsDashboard } from './features/models/ModelsDashboard';
import { SettingsDashboard } from './features/settings/SettingsDashboard';
import { MarketplaceDashboard } from './features/marketplace/MarketplaceDashboard';
import { DeveloperDashboard } from './features/developer/DeveloperDashboard';

const App: React.FC = () => {
  return (
    <Router>
      <div className="flex h-screen ip-surface">
        <Sidebar />
        <main className="flex-1 overflow-hidden relative">
          <Routes>
            <Route path="/" element={<Navigate to="/trade" replace />} />
            <Route path="/trade" element={<ChatFeed />} />
            <Route path="/solvers" element={<SolversDashboard />} />
            <Route path="/models" element={<ModelsDashboard />} />
            <Route path="/marketplace" element={<MarketplaceDashboard />} />
            <Route path="/developer" element={<DeveloperDashboard />} />
            {/* Conversation history now lives in the Chat rail */}
            <Route path="/history" element={<Navigate to="/trade" replace />} />
            <Route path="/profile" element={<ProfileDashboard />} />
            <Route path="/settings" element={<SettingsDashboard />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

export default App;
