import { globalCache } from '../../core/cache/MemoryCache';
import { LastGood } from '../../core/cache/LastGood';
import { HttpClient } from '../../core/http/HttpClient';
import { localDay } from '../dolar/dollarHistory';
import { BcraKey, getBcraSeries, lastPoint, SeriesPoint, SeriesRow, toMonthly, untilDay } from './bcraSeries';

export interface Indicator extends SeriesPoint {
  /** Últimos valores en orden cronológico, para el gráfico. */
  readonly series: readonly number[];
}

/** `null` cuando la fuente no respondió. Nunca se completa con un valor fijo. */
export interface MacroOverviewDto {
  readonly version: 2;
  /** Puntos básicos */
  readonly countryRisk: Indicator | null;
  readonly monthlyInflation: Indicator | null;
  readonly yearlyInflation: Indicator | null;
  /** Expectativas para los próximos 12 meses, en porcentaje acumulado. */
  readonly expectedInflation: Indicator | null;
  /** AAAA-MM-DD */
  readonly nextInflationDate: string | null;
  readonly uva: Indicator | null;
  /** Millones de dólares */
  readonly reserves: Indicator | null;
  /** Millones de pesos */
  readonly monetaryBase: Indicator | null;
  readonly publicCash: Indicator | null;
  readonly bankCash: Indicator | null;
  readonly bankAccounts: Indicator | null;
  /** Millones de dólares */
  readonly privateUsdDeposits: Indicator | null;
  /** Tasas nominales anuales */
  readonly rates: {
    readonly deposits30: Indicator | null;
    readonly badlar: Indicator | null;
    readonly tm20: Indicator | null;
    readonly tamar: Indicator | null;
  };
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

const toIndicator = (rows: readonly SeriesRow[] | null): Indicator | null => {
  const point = lastPoint(rows);
  return point && rows ? { ...point, series: rows.map((r) => r.value) } : null;
};

const countryRisk = new LastGood<SeriesRow[]>(15 * 60 * 1000, 3 * 24 * 60 * 60 * 1000);
const inflationDate = new LastGood<string>(6 * 60 * 60 * 1000, 24 * 60 * 60 * 1000);

/** Últimos 30 días de ArgentinaDatos. */
export const getCountryRiskRows = (): Promise<SeriesRow[] | null> =>
  countryRisk.get('riesgo-pais', async () => {
    const raw = await HttpClient.get<unknown>('https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais', {
      timeoutMs: 10_000,
    });
    if (!Array.isArray(raw)) return null;
    const rows = raw
      .slice(-30)
      .flatMap((r: unknown) =>
        isRecord(r) && typeof r.valor === 'number' && r.valor > 0 && typeof r.fecha === 'string'
          ? [{ date: r.fecha.slice(0, 10), value: r.valor }]
          : []
      );
    return rows.length > 0 ? rows : null;
  });

/** Fecha del próximo dato de inflación, en formato AAAA-MM-DD. */
export const getNextInflationDate = (): Promise<string | null> =>
  inflationDate.get('ipc', async () => {
    const raw = await HttpClient.get<unknown>('https://api.argly.com.ar/v1/ipc', { timeoutMs: 8000 });
    const next = isRecord(raw) && isRecord(raw.data) ? raw.data.fecha_proximo_informe : null;
    return typeof next === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(next) ? next.split('/').reverse().join('-') : null;
  });

/** Series que se ofrecen completas, con un valor por mes. `scale` lleva el valor del BCRA a la unidad publicada. */
const MONTHLY_SERIES: Readonly<Record<string, { key: BcraKey; limit: number; scale: number; unit: string }>> = {
  ipc: { key: 'monthlyInflation', limit: 36, scale: 1, unit: '%' },
  reservas: { key: 'reserves', limit: 900, scale: 1, unit: 'Millones USD' },
  base_monetaria: { key: 'monetaryBase', limit: 900, scale: 1 / 1000, unit: 'Miles de Millones ARS' },
};

export class MacroService {
  private static readonly TTL_MS = 5 * 60 * 1000;

  static async getOverview(): Promise<MacroOverviewDto> {
    return globalCache.getOrSet('macro_overview_v2', () => this.load(), MacroService.TTL_MS);
  }

  private static async load(): Promise<MacroOverviewDto> {
    const today = localDay(new Date());
    const bcra = async (key: BcraKey, limit = 20) => {
      const rows = await getBcraSeries(key, limit);
      return toIndicator(rows && untilDay(rows, today));
    };
    const [
      risk,
      nextInflationDate,
      monthlyInflation,
      yearlyInflation,
      expectedInflation,
      uva,
      reserves,
      monetaryBase,
      publicCash,
      bankCash,
      bankAccounts,
      privateUsdDeposits,
      deposits30,
      badlar,
      tm20,
      tamar,
    ] = await Promise.all([
      getCountryRiskRows(),
      getNextInflationDate(),
      bcra('monthlyInflation', 12),
      bcra('yearlyInflation', 12),
      bcra('expectedInflation', 12),
      bcra('uva', 60),
      bcra('reserves'),
      bcra('monetaryBase'),
      bcra('publicCash'),
      bcra('bankCash'),
      bcra('bankAccounts'),
      bcra('privateUsdDeposits'),
      bcra('deposits30'),
      bcra('badlar'),
      bcra('tm20'),
      bcra('tamar'),
    ]);
    return {
      version: 2,
      countryRisk: toIndicator(risk),
      monthlyInflation,
      yearlyInflation,
      expectedInflation,
      nextInflationDate,
      uva,
      reserves,
      monetaryBase,
      publicCash,
      bankCash,
      bankAccounts,
      privateUsdDeposits,
      rates: { deposits30, badlar, tm20, tamar },
    };
  }

  static hasMonthlySeries(code: string): boolean {
    return code in MONTHLY_SERIES;
  }

  /** Serie mensual del BCRA, o `null` si no responde. */
  static async getMonthlySeries(code: string) {
    const config = MONTHLY_SERIES[code];
    const rows = config ? await getBcraSeries(config.key, config.limit) : null;
    return (
      rows &&
      toMonthly(rows).map((r) => ({
        seriesCode: code,
        period: r.date.slice(0, 7),
        date: r.date,
        value: r.value * config.scale,
        unit: config.unit,
        source: 'BCRA',
      }))
    );
  }
}
