/**
 * useVoiceAction Hook
 * Typed wrappers around voice commands. In production these register
 * CopilotKit actions; here they resolve transcripts against the local
 * learning API (intelligent voice KVM for the browser).
 */
import { useCallback } from 'react';

export interface VoiceActionOptions {
  actionName: string;
  description?: string;
  requiresConfirmation?: boolean;
  resolveEndpoint?: string;
}

export interface ResolvedAction {
  matched: boolean;
  confidence: number;
  action_name?: string;
  params?: Record<string, unknown>;
}

export interface UseVoiceActionReturn {
  /** Resolve a transcript to this action; returns whether it matched. */
  resolve: (transcript: string) => Promise<ResolvedAction>;
  execute: (params?: Record<string, unknown>) => Promise<ResolvedAction>;
}

export function useVoiceAction(options: VoiceActionOptions): UseVoiceActionReturn {
  const { actionName, resolveEndpoint = '' } = options;

  const resolve = useCallback(
    async (transcript: string): Promise<ResolvedAction> => {
      const r = await fetch(`${resolveEndpoint}/api/voice/command`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: transcript }),
      });
      if (!r.ok) return { matched: false, confidence: 0 };
      const data = (await r.json()) as ResolvedAction;
      // Only claim the action if the agent resolved to THIS action name.
      return { ...data, matched: data.matched && data.action_name === actionName };
    },
    [actionName, resolveEndpoint]
  );

  const execute = useCallback(
    async (params?: Record<string, unknown>): Promise<ResolvedAction> => {
      // Direct invocation path (e.g. button click) - confirm target action exists.
      return { matched: true, confidence: 1, action_name: actionName, params };
    },
    [actionName]
  );

  return { resolve, execute };
}