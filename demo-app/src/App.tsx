import React, { useCallback } from 'react';
import { Routes, Route, useNavigate } from 'react-router-dom';
import { VoiceAgentProvider } from '@voice-web/react-agent';
import type { VoiceConfig } from '@voice-web/react-agent';
import Dashboard from './pages/Dashboard';
import Invoices from './pages/Invoices';
import Settings from './pages/Settings';
import '@voice-web/react-agent/styles.css';
import './styles.css';

/**
 * App shell. Voice KVM loop:
 *  1. User speaks (browser speech recognition in useVoiceScreen)
 *  2. Transcript resolved against learned commands on the agent (fuzzy match)
 *  3. navigate_* actions replay as react-router navigation
 */
function AppShell() {
  const navigate = useNavigate();

  const onNavigate = useCallback((route: string) => {
    navigate(route);
  }, [navigate]);

  const voiceConfig: VoiceConfig = {
    agentUrl: '',
    theme: 'dark',
    onNavigate,
  };

  return (
    <VoiceAgentProvider config={voiceConfig}>
      <div className="app">
        <nav className="app-nav">
          <h1>Operations Portal</h1>
          <div className="nav-links">
            <a href="/" data-voice-target="dashboard">Dashboard</a>
            <a href="/invoices" data-voice-target="invoices">Invoices</a>
            <a href="/settings" data-voice-target="settings">Settings</a>
          </div>
        </nav>
        <main className="app-main">
          <Routes>
            <Route path="/" element={<Dashboard />} />
            <Route path="/invoices" element={<Invoices />} />
            <Route path="/settings" element={<Settings />} />
          </Routes>
        </main>
      </div>
    </VoiceAgentProvider>
  );
}

export default AppShell;