import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Sidebar from './components/Sidebar';
import { ChatFeed } from './features/chat/ChatFeed';

// Feature placeholders
const Solvers = () => <div className="p-8 text-white"><h1 className="text-3xl font-bold">Solvers Route</h1><p>Solvers dashboard goes here.</p></div>;
const History = () => <div className="p-8 text-white"><h1 className="text-3xl font-bold">History</h1><p>Past intents and transactions.</p></div>;
const Settings = () => <div className="p-8 text-white"><h1 className="text-3xl font-bold">Settings</h1><p>Theme, language, and wallet settings.</p></div>;

const App: React.FC = () => {
  return (
    <Router>
      <div className="flex h-screen bg-gray-950">
        <Sidebar />
        <main className="flex-1 overflow-hidden relative">
          <Routes>
            <Route path="/" element={<Navigate to="/trade" replace />} />
            <Route path="/trade" element={<ChatFeed />} />
            <Route path="/solvers" element={<Solvers />} />
            <Route path="/history" element={<History />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
};

export default App;
