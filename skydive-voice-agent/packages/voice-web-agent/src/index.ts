/**
 * Voice Web Navigation Agent
 * A CopilotKit-based voice interface for web navigation
 */

export { VoiceAgentProvider } from './providers/VoiceAgentProvider';
export { useVoiceAgent } from './hooks/useVoiceAgent';
export { VoiceOrb } from './components/VoiceOrb';
export { SidePanel } from './components/SidePanel';
export { KnowledgeBaseUploader } from './components/KnowledgeBaseUploader';

// Types
export type { NavigationState } from './types';
export type { VoiceAgentContextType } from './providers/VoiceAgentProvider';
