import React, { createContext, useContext, useCallback, useState, useEffect, ReactNode } from 'react';
import { useCopilotReadable, useCopilotAction } from '@copilotkit/react-core';
import { NavigationState, AgentStateDelta } from '../types';

export interface VoiceAgentContextType {
  state: NavigationState;
  isProcessing: boolean;
  sendMessage: (content: string) => Promise<void>;
  resetState: () => void;
  backendUrl: string;
}

const VoiceAgentContext = createContext<VoiceAgentContextType | undefined>(undefined);

interface VoiceAgentProviderProps {
  children: ReactNode;
  backendUrl?: string;
  initialState?: Partial<NavigationState>;
}

export function VoiceAgentProvider({ 
  children, 
  backendUrl = 'http://localhost:8001',
  initialState 
}: VoiceAgentProviderProps) {
  const [state, setState] = useState<NavigationState>({
    messages: [],
    current_url: null,
    navigation_history: [],
    kb_context: [],
    ...initialState
  });
  const [isProcessing, setIsProcessing] = useState(false);

  const sendMessage = useCallback(async (content: string) => {
    setIsProcessing(true);
    try {
      const response = await fetch(`${backendUrl}/copilotkit/run`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages: [{ role: 'user', content }],
          state_id: crypto.randomUUID()
        })
      });
      
      const data = await response.json();
      
      setState(prev => ({
        ...prev,
        messages: [...prev.messages, { role: 'user', content }],
        current_url: data.state_delta?.current_url ?? prev.current_url,
        navigation_history: data.state_delta?.navigation_history ?? prev.navigation_history
      }));
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsProcessing(false);
    }
  }, [backendUrl]);

  const resetState = useCallback(() => {
    setState({
      messages: [],
      current_url: null,
      navigation_history: [],
      kb_context: []
    });
  }, []);

  // Expose navigation capabilities to CopilotKit
  useCopilotReadable({
    description: 'Current navigation state including URL and history',
    value: state
  });

  useCopilotAction({
    name: 'navigate',
    description: 'Navigate to a URL',
    parameters: [
      { name: 'url', type: 'string', description: 'The URL to navigate to' }
    ],
    handler: async ({ url }) => {
      await sendMessage(`Navigate to ${url}`);
    }
  });

  useCopilotAction({
    name: 'getNavigationState',
    description: 'Get the current navigation state',
    handler: async () => state
  });

  const contextValue: VoiceAgentContextType = {
    state,
    isProcessing,
    sendMessage,
    resetState,
    backendUrl
  };

  return (
    <VoiceAgentContext.Provider value={contextValue}>
      {children}
    </VoiceAgentContext.Provider>
  );
}

export function useVoiceAgent(): VoiceAgentContextType {
  const context = useContext(VoiceAgentContext);
  if (!context) {
    throw new Error('useVoiceAgent must be used within a VoiceAgentProvider');
  }
  return context;
}
