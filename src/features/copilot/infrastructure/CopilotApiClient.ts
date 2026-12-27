import { API_CONFIG } from '@core/config/api.config';

export interface CopilotMessage {
  readonly role: 'user' | 'assistant';
  readonly content: string;
}

export interface CopilotAnswer {
  readonly reply: string;
  /** `false` si respondió con textos fijos, porque la IA no está disponible. */
  readonly usedAi: boolean;
  /** Momento de los datos usados, ISO 8601. */
  readonly asOf: string;
}

export class TooManyQuestionsError extends Error {}

const TIMEOUT_MS = 120_000;

export const askCopilot = async (messages: readonly CopilotMessage[]): Promise<CopilotAnswer> => {
  const res = await fetch(API_CONFIG.getEndpoint('/api/v1/copilot'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ messages }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (res.status === 429) throw new TooManyQuestionsError();
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const { data }: { data?: CopilotAnswer } = await res.json();
  if (!data?.reply) throw new Error('Respuesta vacía');
  return data;
};
