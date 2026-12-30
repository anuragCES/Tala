/**
 * VoiceAgentProvider Component
 * Thin wrapper providing voice config context to the app.
 */
import React, { createContext, useContext, ReactNode } from 'react';
import type { VoiceConfig } from '../types';
import { VoiceWidget } from './VoiceWidget';

interface VoiceAgentContextValue {
  config: VoiceConfig;
}

const VoiceAgentContext = createContext<VoiceAgentContextValue | null>(null);

export function useVoiceAgent(): VoiceAgentContextValue {
  const ctx = useContext(VoiceAgentContext);
  if (!ctx) throw new Error('useVoiceAgent must be used within VoiceAgentProvider');
  return ctx;
}

interface VoiceAgentProviderProps {
  config: VoiceConfig;
  children: ReactNode;
}

export function VoiceAgentProvider({ config, children }: VoiceAgentProviderProps) {
  return (
    <VoiceAgentContext.Provider value={{ config }}>
      <VoiceWidget config={config}>{children}</VoiceWidget>
    </VoiceAgentContext.Provider>
  );
}

export default VoiceAgentProvider;