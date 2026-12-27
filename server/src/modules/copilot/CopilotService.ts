import { askGemini } from './geminiClient';
import { answerLocally } from './localAnswer';
import { describeContext, loadMarketContext } from './marketContext';

export interface ChatMessage {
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

const MAX_MESSAGES = 10;
const MAX_LENGTH = 2_000;

/** Toma los últimos mensajes válidos, desde el primero del usuario. `null` si el último no es una pregunta. */
export const parseMessages = (raw: unknown): ChatMessage[] | null => {
  if (!Array.isArray(raw)) return null;
  const valid = raw.flatMap((m: unknown): ChatMessage[] => {
    if (typeof m !== 'object' || m === null) return [];
    const { role, content } = m as Record<string, unknown>;
    if ((role !== 'user' && role !== 'assistant') || typeof content !== 'string' || !content.trim()) return [];
    return [{ role, content: content.trim().slice(0, MAX_LENGTH) }];
  });
  const recent = valid.slice(-MAX_MESSAGES);
  const messages = recent.slice(recent.findIndex((m) => m.role === 'user'));
  return messages.at(-1)?.role === 'user' ? messages : null;
};

export class CopilotService {
  static async answer(messages: readonly ChatMessage[]): Promise<CopilotAnswer> {
    const context = await loadMarketContext();
    const reply = await askGemini(messages, describeContext(context));
    return {
      reply: reply ?? answerLocally(messages[messages.length - 1].content, context),
      usedAi: reply !== null,
      asOf: context.asOf,
    };
  }
}
