import React, { useEffect, useState } from 'react';
import { useVoiceAgent } from '../providers/VoiceAgentProvider';

interface VoiceOrbProps {
  onMessage?: (content: string) => void;
  style?: React.CSSProperties;
}

export function VoiceOrb({ onMessage, style }: VoiceOrbProps) {
  const { isProcessing } = useVoiceAgent();
  const [isListening, setIsListening] = useState(false);

  useEffect(() => {
    if (isProcessing) {
      // Auto-stop listening when processing starts
      setIsListening(false);
    }
  }, [isProcessing]);

  const handleToggleListening = () => {
    if (isListening) {
      setIsListening(false);
      // Stop microphone logic here
    } else {
      setIsListening(true);
      // Start microphone and speech recognition logic here
      navigator.mediaDevices.getUserMedia({ audio: true })
        .then(stream => {
          // Setup speech recognition
          const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
          if (SpeechRecognition) {
            const recognition = new SpeechRecognition();
            recognition.continuous = true;
            recognition.interimResults = true;
            
            recognition.onresult = (event: any) => {
              let transcript = '';
              for (let i = event.resultIndex; i < event.results.length; i++) {
                transcript += event.results[i][0].transcript;
              }
              if (transcript && onMessage) {
                onMessage(transcript);
              }
            };
            
            recognition.start();
          }
        })
        .catch(err => {
          console.error('Microphone access denied:', err);
          setIsListening(false);
        });
    }
  };

  return (
    <button
      onClick={handleToggleListening}
      style={{
        width: '64px',
        height: '64px',
        borderRadius: '50%',
        border: 'none',
        background: isListening 
          ? 'radial-gradient(circle, #ff6b6b 0%, #ee5a5a 100%)' 
          : 'radial-gradient(circle, #4ecdc4 0%, #44a08d 100%)',
        cursor: 'pointer',
        boxShadow: isListening
          ? '0 0 20px rgba(255, 107, 107, 0.6), 0 0 40px rgba(255, 107, 107, 0.3)'
          : '0 4px 15px rgba(0, 0, 0, 0.2)',
        transition: 'all 0.3s ease',
        position: 'fixed',
        bottom: '24px',
        right: '24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        ...style
      }}
      aria-label={isListening ? 'Stop listening' : 'Start voice command'}
    >
      <span style={{ 
        color: 'white', 
        fontSize: '24px', 
        pointerEvents: 'none' 
      }}>
        {isListening ? '🔴' : '🎤'}
      </span>
      {isProcessing && (
        <span style={{
          position: 'absolute',
          top: '-4px',
          right: '-4px',
          width: '12px',
          height: '12px',
          background: '#fff',
          borderRadius: '50%',
          animation: 'pulse 1s infinite'
        }} />
      )}
    </button>
  );
}
