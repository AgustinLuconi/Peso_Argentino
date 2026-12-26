import { API_CONFIG } from '@core/config/api.config';
import { CACHE_TTL, smartCache } from '@core/infrastructure/SmartCacheAdapter';
import { BreachPoint } from '../domain/BreachHistory';

const TIMEOUT_MS = 90_000;

/** Falla con un error si no hay historial real. */
export const getBreachHistory = (): Promise<readonly BreachPoint[]> =>
  smartCache.getOrFetch<readonly BreachPoint[]>(
    'breach_history_v1',
    async () => {
      const res = await fetch(API_CONFIG.getEndpoint('/api/v1/dolar/breach-history'), {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { data }: { data?: BreachPoint[] } = await res.json();
      if (!data?.length) throw new Error('Respuesta sin datos');
      return data;
    },
    CACHE_TTL.MACRO_SERIES
  );
