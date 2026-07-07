import React, { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import { CommandPalette } from './components/CommandPalette';
import { DownloadTray } from './components/DownloadTray';
import { ChatFeed } from './features/chat/ChatFeed';
import { SolversDashboard } from './features/solvers/SolversDashboard';
import { ProfileDashboard } from './features/profile/ProfileDashboard';

import { ModelsDashboard } from './features/models/ModelsDashboard';
import { ModelDetailPane } from './features/models/ModelDetailPane';
import { SettingsDashboard } from './features/settings/SettingsDashboard';
import { MarketplaceDashboard } from './features/marketplace/MarketplaceDashboard';
import { DeveloperDashboard } from './features/developer/DeveloperDashboard';
import { getPreferences } from './lib/preferences';
import { getLocalServerStatus, startLocalServer } from './lib/qvac-client';

const App: React.FC = () => {
  // Auto-start the local inference server on launch if the user opted in
  // (Settings → Local Server). Lives here, not in the Developer tab, so it
  // runs regardless of which page the app opens to.
  useEffect(() => {
    if (!getPreferences().localServerAutoStart) return;
    getLocalServerStatus().then(status => {
      if (!status.running) startLocalServer().catch(console.error);
    }).catch(console.error);
  }, []);

  return (
    <Router>
      <div className="flex h-screen ip-surface">
        <Sidebar />
        {/* pt-14 reserves space for Sidebar's fixed mobile top bar (hidden at lg+) */}
        <main className="flex-1 min-w-0 overflow-hidden relative pt-14 lg:pt-0">
          <Routes>
            <Route path="/" element={<Navigate to="/trade" replace />} />
            <Route path="/trade" element={<ChatFeed />} />
            <Route path="/solvers" element={<SolversDashboard />} />
            <Route path="/models" element={<ModelsDashboard />}>
              <Route path=":modelId" element={<ModelDetailPane />} />
            </Route>
            <Route path="/marketplace" element={<MarketplaceDashboard />} />
            <Route path="/developer" element={<DeveloperDashboard />} />
            {/* Conversation history now lives in the Chat rail */}
            <Route path="/history" element={<Navigate to="/trade" replace />} />
            <Route path="/profile" element={<ProfileDashboard />} />
            <Route path="/settings" element={<SettingsDashboard />} />
          </Routes>
        </main>
        <CommandPalette />
        <DownloadTray />
      </div>
    </Router>
  );
};

export default App;
