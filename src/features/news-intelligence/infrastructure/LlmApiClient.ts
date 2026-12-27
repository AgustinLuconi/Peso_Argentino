import { API_CONFIG } from '@core/config/api.config';

export interface LlmChatResponseDto {
  readonly reply: string;
  readonly suggestions: readonly string[];
  readonly provider: string;
  readonly latencyMs: number;
}

export interface LlmEngineStatusDto {
  readonly activeEngine: string;
  readonly freeTierEnabled: boolean;
  readonly hasCustomApiKey: boolean;
  readonly costPerQueryUsd: number;
  readonly supportedFeatures: readonly string[];
}

export class LlmApiClient {
  private static readonly BASE_URL = API_CONFIG.getEndpoint('/api/v1/llm');

  static async getStatus(): Promise<LlmEngineStatusDto | null> {
    try {
      const res = await fetch(`${this.BASE_URL}/status`);
      if (!res.ok) return null;
      const json = await res.json();
      return json.data;
    } catch {
      return null;
    }
  }

  static async askAssistant(
    messages: Array<{ role: 'user' | 'assistant' | 'system'; content: string }>
  ): Promise<LlmChatResponseDto | null> {
    try {
      const res = await fetch(`${this.BASE_URL}/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ messages }),
      });
      if (!res.ok) return null;
      const json = await res.json();
      return json.data;
    } catch {
      return null;
    }
  }
}
