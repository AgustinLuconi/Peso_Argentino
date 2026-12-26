import { API_CONFIG } from '@core/config/api.config';
import { CACHE_TTL, smartCache } from '@core/infrastructure/SmartCacheAdapter';
import { SavingsOption } from '../domain/savings';

const TIMEOUT_MS = 90_000;

/** Falla con un error si no hay tasas reales. */
export const getSavingsOptions = (): Promise<readonly SavingsOption[]> =>
  smartCache.getOrFetch<readonly SavingsOption[]>(
    'savings_options_v1',
    async () => {
      const res = await fetch(API_CONFIG.getEndpoint('/api/v1/rates/comparison'), {
        signal: AbortSignal.timeout(TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { data }: { data?: { options?: SavingsOption[] } } = await res.json();
      if (!data?.options?.length) throw new Error('Respuesta sin datos');
      return data.options;
    },
    CACHE_TTL.BCRA_RATES
  );
