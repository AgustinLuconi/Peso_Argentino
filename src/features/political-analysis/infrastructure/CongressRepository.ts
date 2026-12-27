import { API_CONFIG } from '@core/config/api.config';
import { CACHE_TTL, smartCache } from '@core/infrastructure/SmartCacheAdapter';
import { CongressOverview } from '../domain/BillVote';

const TIMEOUT_MS = 90_000;

/** Falla con un error si no hay votaciones reales. */
export const getCongressVotes = (): Promise<CongressOverview> =>
  smartCache.getOrFetch<CongressOverview>(
    'congress_votes_v2',
    async () => {
      const res = await fetch(API_CONFIG.getEndpoint('/api/v1/congress/votes'), { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { data }: { data?: CongressOverview & { version?: number } } = await res.json();
      if (data?.version !== 2) throw new Error('Respuesta de una versión anterior');
      return data;
    },
    CACHE_TTL.POLITICAL_LAWS
  );
