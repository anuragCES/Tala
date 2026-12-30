export interface NavigationState {
  messages: Array<{
    role: 'user' | 'assistant' | 'system';
    content: string;
  }>;
  current_url: string | null;
  navigation_history: Array<{
    action: string;
    url?: string;
    timestamp: string;
  }>;
  kb_context: string[];
}

export interface AgentStateDelta {
  current_url?: string | null;
  navigation_history?: Array<{
    action: string;
    url?: string;
    timestamp: string;
  }>;
}
