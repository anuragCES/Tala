import React, { useEffect, useState } from 'react';
import type { LearnedCommand } from '@voice-web/react-agent';

export default function Settings() {
  const [commands, setCommands] = useState<LearnedCommand[]>([]);
  const [forgetPhrase, setForgetPhrase] = useState('');

  const refresh = async () => {
    try {
      const r = await fetch('/api/learn/list');
      if (r.ok) setCommands((await r.json()).commands ?? []);
    } catch { /* offline */ }
  };

  useEffect(() => { void refresh(); }, []);

  const forget = async () => {
    await fetch(`/api/learn?phrase=${encodeURIComponent(forgetPhrase)}`, {
      method: 'DELETE',
    });
    setForgetPhrase('');
    void refresh();
  };

  return (
    <div className="page" id="settings-page">
      <h2 id="settings-title">Voice KVM Settings</h2>

      <section className="settings-section" id="learned-commands">
        <h3>Learned voice commands</h3>
        <p className="hint">
          Teach new commands from the voice widget (Learned tab). The agent resolves
          spoken phrases to these actions with fuzzy matching.
        </p>
        <table className="invoices-table">
          <thead>
            <tr><th>Phrase</th><th>Action</th><th>Uses</th><th>Learned</th></tr>
          </thead>
          <tbody>
            {commands.map((c, i) => (
              <tr key={i} id={`learned-${i}`}>
                <td>{c.phrase}</td>
                <td><code>{c.action_name}</code></td>
                <td>{c.uses}</td>
                <td>{new Date(c.learned_at).toLocaleString()}</td>
              </tr>
            ))}
            {commands.length === 0 && (
              <tr><td colSpan={4}>Nothing learned yet.</td></tr>
            )}
          </tbody>
        </table>
      </section>

      <section className="settings-section">
        <h3>Forget a command</h3>
        <div className="settings-row">
          <input
            type="text"
            placeholder="exact phrase to forget"
            value={forgetPhrase}
            onChange={(e) => setForgetPhrase(e.target.value)}
          />
          <button onClick={forget} disabled={!forgetPhrase.trim()}>Forget</button>
        </div>
      </section>
    </div>
  );
}