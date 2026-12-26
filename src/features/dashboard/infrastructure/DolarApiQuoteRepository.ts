import { API_CONFIG } from '@core/config/api.config';
import { changePercent, Indicator, MacroOverview, monthName, shortDay } from '@core/domain/MacroOverview';
import { CACHE_TTL, smartCache } from '@core/infrastructure/SmartCacheAdapter';
import { DashboardMetricsDto, DashboardRepositoryPort } from '../application/DashboardRepositoryPort';
import { MacroKpi } from '../domain/MacroKpi';
import { DollarType, MarketQuote } from '../domain/MarketQuote';

interface BackendQuote {
  readonly type: DollarType;
  readonly name: string;
  readonly buyPrice: number;
  readonly sellPrice: number;
  readonly variation24h: number | null;
  readonly sparkline: readonly number[];
  readonly updatedAt: string;
}

interface DolarApiItem {
  readonly casa: string;
  readonly compra: number | null;
  readonly venta: number;
}

const HOUSES: Readonly<Record<string, readonly [DollarType, string]>> = {
  oficial: ['oficial', 'Dólar Oficial (BNA)'],
  blue: ['blue', 'Dólar Libre / Blue'],
  bolsa: ['mep', 'Dólar MEP (Bolsa AL30)'],
  contadoconliqui: ['ccl', 'Contado con Liquidación (CCL)'],
  tarjeta: ['tarjeta', 'Dólar Tarjeta / Turista'],
  cripto: ['cripto', 'Dólar Cripto (USDT/ARS)'],
  mayorista: ['mayorista', 'Dólar Mayorista (A3500)'],
};

/** Render apaga el servidor gratuito cuando no se usa. Mientras despierta se muestra el dólar desde DolarApi. */
const BACKEND_TIMEOUT_MS = 12_000;

const number = (n: number, decimals = 0) =>
  n.toLocaleString('es-AR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });

const buildKpis = (macro: MacroOverview): MacroKpi[] => {
  const kpi = (
    id: string,
    title: string,
    indicator: Indicator | null,
    format: (n: number) => string,
    period: (i: Indicator) => string,
    variation: (i: Indicator) => number | undefined = changePercent
  ): MacroKpi[] =>
    indicator
      ? [
          new MacroKpi({
            id,
            title,
            value: format(indicator.value),
            numericValue: indicator.value,
            variation: variation(indicator),
            period: period(indicator),
            historicalSeries: [...indicator.series],
          }),
        ]
      : [];
  const onDate = (i: Indicator) => `al ${shortDay(i.date)}`;

  return [
    ...kpi('riesgo-pais', 'Riesgo país', macro.countryRisk, (n) => `${number(n)} puntos`, onDate),
    ...kpi(
      'inflacion-mensual',
      'Inflación mensual',
      macro.monthlyInflation,
      (n) => `${number(n, 1)}%`,
      (i) => `en ${monthName(i.date)}${i.previous === null ? '' : `, antes ${number(i.previous, 1)}%`}`,
      () => undefined
    ),
    ...kpi('reservas-bcra', 'Reservas brutas', macro.reserves, (n) => `US$ ${number(n)} M`, onDate),
    ...kpi('base-monetaria', 'Base monetaria', macro.monetaryBase, (n) => `$ ${number(n / 1_000_000, 1)} billones`, onDate),
    ...kpi('uva-valor', 'Valor de la UVA', macro.uva, (n) => `$ ${number(n, 2)}`, onDate),
  ];
};

export class DolarApiQuoteRepository implements DashboardRepositoryPort {
  getDashboardMetrics(): Promise<DashboardMetricsDto> {
    return smartCache.getOrFetch<DashboardMetricsDto>(
      'dashboard_metrics_v3',
      async () => {
        try {
          return await this.fromBackend();
        } catch (error) {
          console.warn('[DolarApiQuoteRepository] Sin servidor, se consulta DolarApi:', error);
          return await this.fromDolarApi();
        }
      },
      CACHE_TTL.DOLLAR_SPOT
    );
  }

  private async fromBackend(): Promise<DashboardMetricsDto> {
    const res = await fetch(API_CONFIG.getEndpoint('/api/v1/dashboard/metrics'), {
      signal: AbortSignal.timeout(BACKEND_TIMEOUT_MS),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const { data }: { data?: { quotes?: BackendQuote[]; macro?: MacroOverview } } = await res.json();
    // La versión anterior del servidor traía variaciones y reservas fijas: no se acepta
    if (data?.macro?.version !== 2 || !data.quotes?.length) throw new Error('Respuesta sin datos reales');
    return {
      quotes: data.quotes.map((q) => new MarketQuote({ ...q, historicalSparkline: [...q.sparkline] })),
      kpis: buildKpis(data.macro),
    };
  }

  /** Solo precios: DolarApi no informa variaciones ni datos del BCRA. */
  private async fromDolarApi(): Promise<DashboardMetricsDto> {
    const res = await fetch('https://dolarapi.com/v1/dolares', { signal: AbortSignal.timeout(10_000) });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const items: DolarApiItem[] = await res.json();
    const quotes = items.flatMap((item) => {
      const house = HOUSES[item.casa];
      if (!house || !(item.venta > 0)) return [];
      const buy = item.compra || item.venta;
      const [type, name] = house;
      // Con pocas operaciones, el MEP y el CCL pueden traer una venta absurda
      if ((type === 'mep' || type === 'ccl') && item.venta / buy > 1.05) return [];
      return [
        new MarketQuote({
          type,
          name,
          buyPrice: buy,
          sellPrice: item.venta,
          variation24h: null,
          historicalSparkline: [],
          updatedAt: '',
        }),
      ];
    });
    if (quotes.length === 0) throw new Error('DolarApi respondió sin cotizaciones');
    return { quotes, kpis: [] };
  }
}
