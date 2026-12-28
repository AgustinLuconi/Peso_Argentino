import { API_CONFIG } from '@core/config/api.config';
import { CACHE_TTL, smartCache } from '@core/infrastructure/SmartCacheAdapter';
import { TradeSummary } from '../domain/TradeSummary';

/** Falla con un error si no hay datos reales. */
export const getTradeSummary = (): Promise<TradeSummary> =>
  smartCache.getOrFetch<TradeSummary>(
    'trade_summary_v1',
    async () => {
      const res = await fetch(API_CONFIG.getEndpoint('/api/v1/macro/trade'), { signal: AbortSignal.timeout(90_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { data }: { data?: TradeSummary & { version?: number } } = await res.json();
      if (data?.version !== 1) throw new Error('Respuesta incompleta');
      return data;
    },
    CACHE_TTL.MACRO_SERIES
  );
