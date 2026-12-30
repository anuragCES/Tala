/**
 * VoiceWidget Component
 * Skydive-style responsive voice control interface.
 * - Docked side-panel on desktop (>=768px)
 * - Floating orb on mobile (<768px)
 * Uses useVoiceScreen for browser speech recognition + learning API resolution.
 */
import React, { useState, useCallback, useRef } from 'react';
import { useVoiceScreen } from '../hooks/useVoiceScreen';
import { showHalo } from '../halo';
import type { VoiceConfig, ResolvedAction, LearnedCommand } from '../types';

interface VoiceWidgetProps {
  config: VoiceConfig;
  children?: React.ReactNode;
}

export function VoiceWidget({ config, children }: VoiceWidgetProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [activeTab, setActiveTab] = useState<'chat' | 'learn'>('chat');
  const [learnPhrase, setLearnPhrase] = useState('');
  const [learnAction, setLearnAction] = useState('');
  const [commands, setCommands] = useState<LearnedCommand[]>([]);
  const [resolvedLog, setResolvedLog] = useState<ResolvedAction[]>([]);
  const [typedCommand, setTypedCommand] = useState('');

  const onResolved = useCallback((action: ResolvedAction) => {
    setResolvedLog((prev) => [action, ...prev].slice(0, 20));
    // Route navigation for learned navigate actions
    const name = action.action_name ?? '';
    if (name.startsWith('navigate_') && config.onNavigate) {
      // Halo over the target control first, then navigate after a beat so the
      // user sees what the agent is about to touch.
      showHalo(name);
      window.setTimeout(() => config.onNavigate!(name.replace('navigate_', '/')), 350);
    } else if (name) {
      showHalo(name);
    }
    // Refresh learned command list
    void refreshCommands();
  }, [config]);

  const screen = useVoiceScreen({
    config,
    resolveEndpoint: config.agentUrl ?? '',
    onResolved,
  });

  const refreshCommands = async () => {
    try {
      const base = config.agentUrl ?? '';
      const r = await fetch(`${base}/api/learn/list`);
      if (r.ok) {
        const data = await r.json();
        setCommands(data.commands ?? []);
      }
    } catch {
      /* offline: keep current list */
    }
  };

  const teachCommand = async () => {
    if (!learnPhrase.trim() || !learnAction.trim()) return;
    try {
      const base = config.agentUrl ?? '';
      const r = await fetch(`${base}/api/learn`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          phrase: learnPhrase.trim(),
          action_name: learnAction.trim().toLowerCase().replace(/\s+/g, '_'),
        }),
      });
      if (r.ok) {
        setLearnPhrase('');
        setLearnAction('');
        void refreshCommands();
      }
    } catch {
      /* ignore */
    }
  };

  return (
    <div className={`voice-widget ${isExpanded ? 'expanded' : ''}`}>
      {!isExpanded && (
        <button
          className="voice-widget-trigger"
          onClick={() => { setIsExpanded(true); void refreshCommands(); }}
          aria-label="Open voice assistant"
        >
          🎙️
        </button>
      )}

      {isExpanded && (
        <div className="voice-widget-panel" role="dialog" aria-label="Voice assistant">
          <div className="voice-widget-header">
            <h2>Voice Assistant</h2>
            <button onClick={() => setIsExpanded(false)} aria-label="Close">✕</button>
          </div>

          <div className="voice-tabs" role="tablist">
            <button
              role="tab"
              aria-selected={activeTab === 'chat'}
              className={activeTab === 'chat' ? 'active' : ''}
              onClick={() => setActiveTab('chat')}
            >
              Voice
            </button>
            <button
              role="tab"
              aria-selected={activeTab === 'learn'}
              className={activeTab === 'learn' ? 'active' : ''}
              onClick={() => setActiveTab('learn')}
            >
              Learned ({commands.length})
            </button>
          </div>

          <div className="voice-tab-content">
            {activeTab === 'chat' ? (
              <>
                {screen.error && <div className="voice-error">{screen.error}</div>}
                <div className="voice-listening">
                  {screen.isListening ? '🔴 Listening…' : 'Tap the mic and speak'}
                </div>
                {screen.transcript && (
                  <div className="voice-transcript" data-testid="transcript">
                    {screen.transcript}
                  </div>
                )}
                <div className="voice-controls">
                  <button
                    className={`voice-mic ${screen.isListening ? 'active' : ''}`}
                    onClick={screen.isListening ? screen.stopListening : screen.startListening}
                    aria-label={screen.isListening ? 'Stop listening' : 'Start listening'}
                  >
                    🎤
                  </button>
                  <input
                    className="voice-typed"
                    type="text"
                    placeholder='Type a command, e.g. "go to invoices"'
                    value={typedCommand}
                    onChange={(e) => setTypedCommand(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter' && typedCommand.trim()) {
                        const text = typedCommand.trim();
                        setTypedCommand('');
                        void screen.resolveTranscript(text);
                      }
                    }}
                  />
                </div>
                {resolvedLog.length > 0 && (
                  <div className="voice-resolved-log">
                    <h3>Resolved actions</h3>
                    {resolvedLog.map((r, i) => (
                      <div key={i} className="voice-resolved-item">
                        <code>{r.action_name ?? '(none)'}</code>
                        <span> conf {r.confidence}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="voice-learn-panel">
                <h3>Teach a new command</h3>
                <input
                  type="text"
                  placeholder='Phrase, e.g. "show my invoices"'
                  value={learnPhrase}
                  onChange={(e) => setLearnPhrase(e.target.value)}
                />
                <input
                  type="text"
                  placeholder='Action name, e.g. navigate_invoices'
                  value={learnAction}
                  onChange={(e) => setLearnAction(e.target.value)}
                />
                <button className="voice-learn-btn" onClick={teachCommand}>
                  Learn it
                </button>
                <h3>Known commands</h3>
                <div className="voice-kb-files">
                  {commands.map((c, i) => (
                    <div key={i} className="voice-kb-file">
                      “{c.phrase}” → <code>{c.action_name}</code>
                      <span className="voice-uses">×{c.uses}</span>
                    </div>
                  ))}
                  {commands.length === 0 && <div className="voice-kb-file">Nothing learned yet.</div>}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {children}
    </div>
  );
}

export default VoiceWidget;