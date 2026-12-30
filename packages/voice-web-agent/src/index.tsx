/**
 * @voice-web/react-agent
 * Skydive-style voice KVM framework for React: browser speech recognition,
 * learned voice commands (voice KVM), and a responsive voice widget.
 */

// Styles ship separately as @voice-web/react-agent/styles.css (tsc does not
// emit CSS, so importing it from a .ts file would break the build).

export * from './types';
export { VoiceWidget } from './components/VoiceWidget';
export { VoiceAgentProvider, useVoiceAgent } from './components/VoiceAgentProvider';
export { useVoiceScreen } from './hooks/useVoiceScreen';
export type { UseVoiceScreenProps, UseVoiceScreenReturn } from './hooks/useVoiceScreen';
export { useVoiceAction } from './hooks/useVoiceAction';
export type { VoiceActionOptions, UseVoiceActionReturn } from './hooks/useVoiceAction';
export { showHalo, hideHalo, haloTargetFromAction } from './halo';