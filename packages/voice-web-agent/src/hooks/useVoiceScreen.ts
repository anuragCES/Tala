/**
 * useVoiceScreen Hook
 * Voice KVM screen state: listening, transcript, learned-command feedback.
 * Registers UI state as CopilotKit-readable when CopilotKit is present.
 */
import { useState, useEffect, useCallback, useRef } from 'react';
import type { VoiceConfig, HighlightElement, ResolvedAction } from '../types';

export interface UseVoiceScreenProps {
  config: VoiceConfig;
  /** Base URL of the learning/agent API (e2e-agent). */
  resolveEndpoint?: string;
  /** Called whenever a learned command resolves. */
  onResolved?: (action: ResolvedAction) => void;
}

export interface UseVoiceScreenReturn {
  isListening: boolean;
  isSpeaking: boolean;
  transcript: string;
  error: string | null;
  lastResolution: ResolvedAction | null;
  startListening: () => void;
  stopListening: () => void;
  highlightElement: (params: HighlightElement) => void;
  resolveTranscript: (text: string) => Promise<ResolvedAction>;
}

export function useVoiceScreen(props: UseVoiceScreenProps): UseVoiceScreenReturn {
  const { config, resolveEndpoint = '', onResolved } = props;

  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [lastResolution, setLastResolution] = useState<ResolvedAction | null>(null);
  const recognitionRef = useRef<any>(null);

  const highlightElement = useCallback((params: HighlightElement) => {
    const element = document.getElementById(params.elementId);
    if (!element) return;
    element.classList.add('voice-highlight');
    window.setTimeout(() => element.classList.remove('voice-highlight'), params.duration ?? 3000);
    element.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  const resolveTranscript = useCallback(
    async (text: string): Promise<ResolvedAction> => {
      try {
        const r = await fetch(`${resolveEndpoint}/api/voice/command`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ text }),
        });
        if (!r.ok) throw new Error(`resolve failed: ${r.status}`);
        const resolved = (await r.json()) as ResolvedAction;
        setLastResolution(resolved);
        if (resolved.matched && resolved.action_name) {
          onResolved?.(resolved);
        }
        return resolved;
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Unknown error');
        return { matched: false, confidence: 0 };
      }
    },
    [resolveEndpoint, onResolved]
  );

  const startListening = useCallback(() => {
    const SR = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
    if (!SR) {
      setError('Speech recognition not supported in this browser');
      return;
    }
    const rec = new SR();
    rec.continuous = true;
    rec.interimResults = true;
    rec.lang = 'en-US';
    rec.onresult = (event: any) => {
      let interim = '';
      let finalText = '';
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const t = event.results[i][0].transcript;
        if (event.results[i].isFinal) finalText += t;
        else interim += t;
      }
      setTranscript(finalText || interim);
      if (finalText) {
        void resolveTranscript(finalText.trim());
      }
    };
    rec.onerror = (e: any) => setError(String(e.error ?? 'speech error'));
    rec.onend = () => setIsListening(false);
    recognitionRef.current = rec;
    rec.start();
    setIsListening(true);
    setError(null);
  }, [resolveTranscript]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  useEffect(() => () => { recognitionRef.current?.abort?.(); }, []);

  return {
    isListening,
    isSpeaking,
    transcript,
    error,
    lastResolution,
    startListening,
    stopListening,
    highlightElement,
    resolveTranscript,
  };
}