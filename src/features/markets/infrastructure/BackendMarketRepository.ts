import { API_CONFIG } from '@core/config/api.config';
import { smartCache } from '@core/infrastructure/SmartCacheAdapter';
import { AssetAnalysis, MarketData, MarketRepositoryPort } from '../application/MarketRepositoryPort';

const CACHE_MS = 45_000;
/** Render apaga el servidor gratuito cuando no se usa; despertarlo puede tardar cerca de un minuto. */
const TIMEOUT_MS = 90_000;

const request = async (path: string): Promise<unknown> => {
  const res = await fetch(API_CONFIG.getEndpoint(path), { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json: { success?: boolean; data?: unknown } = await res.json();
  if (!json.success || !json.data) throw new Error('Respuesta sin datos');
  return json.data;
};

export class BackendMarketRepository implements MarketRepositoryPort {
  getMarketData(): Promise<MarketData> {
    return smartCache.getOrFetch<MarketData>(
      'markets_v2',
      async () => {
        const data = (await request('/api/v1/markets/assets')) as MarketData & { version?: number };
        // La versión anterior del servidor respondía con precios fijos: no se aceptan
        if (data.version !== 2) throw new Error('El servidor todavía no tiene los datos nuevos');
        return data;
      },
      CACHE_MS
    );
  }

  async getAssetAnalysis(ticker: string): Promise<AssetAnalysis> {
    return (await request(`/api/v1/markets/analysis/${encodeURIComponent(ticker)}`)) as AssetAnalysis;
  }
}
