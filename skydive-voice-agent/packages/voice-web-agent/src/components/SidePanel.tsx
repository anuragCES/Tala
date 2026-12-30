import React from 'react';
import { useVoiceAgent } from '../providers/VoiceAgentProvider';

interface SidePanelProps {
  isOpen: boolean;
  onClose: () => void;
  style?: React.CSSProperties;
}

export function SidePanel({ isOpen, onClose, style }: SidePanelProps) {
  const { state, isProcessing } = useVoiceAgent();

  if (!isOpen) return null;

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      right: 0,
      width: '400px',
      height: '100vh',
      background: 'white',
      boxShadow: '-4px 0 20px rgba(0, 0, 0, 0.1)',
      zIndex: 1000,
      display: 'flex',
      flexDirection: 'column',
      ...style
    }}>
      <div style={{
        padding: '20px',
        borderBottom: '1px solid #e0e0e0',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <h2 style={{ margin: 0, fontSize: '18px' }}>Voice Navigation</h2>
        <button onClick={onClose} style={{
          background: 'none',
          border: 'none',
          fontSize: '24px',
          cursor: 'pointer',
          color: '#666'
        }}>×</button>
      </div>

      <div style={{
        flex: 1,
        overflowY: 'auto',
        padding: '20px'
      }}>
        {state.current_url && (
          <div style={{
            background: '#f5f5f5',
            padding: '12px',
            borderRadius: '8px',
            marginBottom: '20px'
          }}>
            <strong>Current URL:</strong>
            <a 
              href={state.current_url} 
              target="_blank" 
              rel="noopener noreferrer"
              style={{ display: 'block', marginTop: '4px', wordBreak: 'break-all' }}
            >
              {state.current_url}
            </a>
          </div>
        )}

        {state.navigation_history.length > 0 && (
          <div style={{ marginBottom: '20px' }}>
            <h3 style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
              Navigation History
            </h3>
            <ul style={{ listStyle: 'none', padding: 0, margin: 0 }}>
              {state.navigation_history.slice(-5).map((item, index) => (
                <li key={index} style={{
                  padding: '8px 12px',
                  background: '#f9f9f9',
                  borderRadius: '6px',
                  marginBottom: '6px',
                  fontSize: '14px'
                }}>
                  <span style={{ fontWeight: 'bold' }}>{item.action}</span>
                  {item.url && <span style={{ color: '#666' }}> → {item.url}</span>}
                </li>
              ))}
            </ul>
          </div>
        )}

        {isProcessing && (
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '10px',
            color: '#666',
            fontSize: '14px'
          }}>
            <span style={{
              width: '16px',
              height: '16px',
              border: '2px solid #4ecdc4',
              borderRightColor: 'transparent',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }} />
            Processing...
          </div>
        )}

        {state.messages.length > 0 && (
          <div style={{ marginTop: '20px' }}>
            <h3 style={{ fontSize: '14px', color: '#666', marginBottom: '10px' }}>
              Conversation
            </h3>
            {state.messages.slice(-10).map((msg, index) => (
              <div key={index} style={{
                padding: '10px 14px',
                background: msg.role === 'user' ? '#e3f2fd' : '#f0f0f0',
                borderRadius: '8px',
                marginBottom: '8px',
                fontSize: '14px',
                textAlign: msg.role === 'user' ? 'left' : 'left'
              }}>
                <strong style={{ fontSize: '12px', color: '#666' }}>
                  {msg.role === 'user' ? '🗣️ You' : '🤖 Agent'}
                </strong>
                <div style={{ marginTop: '4px' }}>{msg.content}</div>
              </div>
            ))}
          </div>
        )}
      </div>

      <style>{`
        @keyframes spin {
          from { transform: rotate(0deg); }
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
