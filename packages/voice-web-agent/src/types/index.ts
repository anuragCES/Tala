/**
 * @voice-web/react-agent public types
 */

export interface VoiceConfig {
  livekitUrl?: string;
  tokenEndpoint?: string;
  copilotRuntimeUrl?: string;
  /** Base URL of the learning/agent API (e2e-agent), default http://localhost:8002 */
  agentUrl?: string;
  theme?: 'dark' | 'light';
  onNavigate?: (route: string) => void;
}

export interface VoiceAction {
  actionName: string;
  params?: Record<string, unknown>;
  requiresConfirmation?: boolean;
}

export interface HighlightElement {
  elementId: string;
  duration?: number;
}

export interface KBResult {
  text: string;
  score: number;
  source: string;
}

export interface ResolvedAction {
  matched: boolean;
  confidence: number;
  phrase?: string;
  action_name?: string;
  params?: Record<string, unknown>;
  source?: string;
}

export interface LearnedCommand {
  phrase: string;
  action_name: string;
  params?: Record<string, unknown>;
  learned_at: string;
  uses: number;
}