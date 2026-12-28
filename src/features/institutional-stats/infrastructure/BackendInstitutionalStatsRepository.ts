import { API_CONFIG } from '@core/config/api.config';
import { MacroOverview } from '@core/domain/MacroOverview';
import { TimeSeries } from '@core/domain/TimeSeries';
import { CACHE_TTL, smartCache } from '@core/infrastructure/SmartCacheAdapter';
import { getTradeSummary } from './TradeRepository';
import { InstitutionalStatsDto, InstitutionalStatsRepositoryPort } from '../application/InstitutionalStatsRepositoryPort';

const TIMEOUT_MS = 90_000;

const request = async <T>(path: string): Promise<T> => {
  const res = await fetch(API_CONFIG.getEndpoint(path), { signal: AbortSignal.timeout(TIMEOUT_MS) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const json: { data?: T } = await res.json();
  if (!json.data) throw new Error('Respuesta sin datos');
  return json.data;
};

const loadSeries = async (code: string, name: string, unit: string, scale = 1): Promise<TimeSeries> => {
  try {
    const rows = await request<{ period: string; value: number }[]>(`/api/v1/macro/series/${code}?limit=100`);
    return new TimeSeries(name, unit, rows.map((r) => ({ timestamp: r.period, value: r.value * scale })));
  } catch (error) {
    console.warn(`[BackendInstitutionalStatsRepository] ${code}:`, error);
    return new TimeSeries(name, unit, []);
  }
};

const loadTradeSeries = async (): Promise<TimeSeries> => {
  const points = await getTradeSummary().then(
    ({ series }) => series.map((m) => ({ timestamp: m.period, value: Math.round(m.balance) })),
    () => []
  );
  return new TimeSeries('Balanza comercial', 'USD M', points);
};

export class BackendInstitutionalStatsRepository implements InstitutionalStatsRepositoryPort {
  getInstitutionalStats(): Promise<InstitutionalStatsDto> {
    return smartCache.getOrFetch<InstitutionalStatsDto>(
      'institutional_stats_v3',
      async () => {
        const [macro, inflationIndec, grossReservesSeries, monetaryBaseSeries, tradeBalanceSeries] = await Promise.all([
          request<MacroOverview>('/api/v1/macro/overview'),
          loadSeries('ipc', 'Inflación mensual', '%'),
          loadSeries('reservas', 'Reservas brutas del BCRA', 'USD M'),
          // Llega en miles de millones y se muestra en billones
          loadSeries('base_monetaria', 'Base monetaria', '$ B', 1 / 1000),
          loadTradeSeries(),
        ]);
        if (macro.version !== 2) throw new Error('El servidor todavía no tiene los datos nuevos');
        return { macro, series: { inflationIndec, grossReservesSeries, monetaryBaseSeries, tradeBalanceSeries } };
      },
      CACHE_TTL.DOLLAR_SPOT
    );
  }
}
