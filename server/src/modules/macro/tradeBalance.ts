import { LastGood } from '../../core/cache/LastGood';
import { HttpClient } from '../../core/http/HttpClient';

/** Un mes de intercambio comercial, en millones de dólares. */
export interface TradeMonth {
  /** AAAA-MM */
  readonly period: string;
  readonly exports: number;
  readonly imports: number;
  readonly balance: number;
}

export interface TradeFlow {
  readonly value: number;
  /** Variación contra el mismo período del año anterior, en %. `null` si falta algún mes. */
  readonly yearChange: number | null;
}

export interface TradePeriod {
  readonly exports: TradeFlow;
  readonly imports: TradeFlow;
  readonly balance: number;
}

export interface TradeSummary {
  readonly version: 1;
  /** AAAA-MM del último mes publicado. */
  readonly period: string;
  readonly month: TradePeriod;
  /** De enero al último mes. `null` si falta algún mes. */
  readonly yearToDate: TradePeriod | null;
  readonly series: readonly TradeMonth[];
}

const HOUR_MS = 3_600_000;
const MONTHS = 72;
/** Series oficiales del INDEC publicadas en datos.gob.ar: exportaciones, importaciones y saldo. */
const IDS = '74.3_IET_0_M_16,74.3_IIT_0_M_25,74.3_ISC_0_M_19';
const cache = new LastGood<TradeMonth[]>(6 * HOUR_MS, 7 * 24 * HOUR_MS);

const isAmount = (v: unknown): v is number => typeof v === 'number' && Number.isFinite(v);

/** Descarta los meses incompletos o en los que el saldo no es la resta: serían columnas cambiadas. */
export const parseTrade = (raw: unknown): TradeMonth[] => {
  const rows = typeof raw === 'object' && raw !== null ? (raw as { data?: unknown }).data : null;
  if (!Array.isArray(rows)) return [];
  return rows
    .flatMap((row: unknown): TradeMonth[] => {
      if (!Array.isArray(row)) return [];
      const [date, exports, imports, balance] = row as unknown[];
      if (typeof date !== 'string' || !/^\d{4}-\d{2}/.test(date)) return [];
      if (!isAmount(exports) || !isAmount(imports) || !isAmount(balance)) return [];
      if (exports <= 0 || imports <= 0 || Math.abs(exports - imports - balance) > 1) return [];
      return [{ period: date.slice(0, 7), exports, imports, balance }];
    })
    .sort((a, b) => a.period.localeCompare(b.period));
};

const previousYear = (period: string) => `${Number(period.slice(0, 4)) - 1}${period.slice(4)}`;

/** Suma los meses pedidos y los compara con un año antes. `null` si falta alguno. */
const summarize = (byPeriod: ReadonlyMap<string, TradeMonth>, periods: readonly string[]): TradePeriod | null => {
  const pick = (wanted: readonly string[]) => {
    const months = wanted.flatMap((p) => byPeriod.get(p) ?? []);
    if (months.length < wanted.length) return null;
    return {
      exports: months.reduce((sum, m) => sum + m.exports, 0),
      imports: months.reduce((sum, m) => sum + m.imports, 0),
    };
  };
  const current = pick(periods);
  if (!current) return null;
  const before = pick(periods.map(previousYear));
  const flow = (key: 'exports' | 'imports'): TradeFlow => ({
    value: current[key],
    yearChange: before ? (current[key] / before[key] - 1) * 100 : null,
  });
  return { exports: flow('exports'), imports: flow('imports'), balance: current.exports - current.imports };
};

export const summarizeTrade = (series: readonly TradeMonth[]): TradeSummary | null => {
  const last = series.at(-1);
  if (!last) return null;
  const byPeriod = new Map(series.map((m) => [m.period, m]));
  const month = summarize(byPeriod, [last.period]);
  if (!month) return null;
  const [year, number] = last.period.split('-');
  const soFar = Array.from({ length: Number(number) }, (_, i) => `${year}-${String(i + 1).padStart(2, '0')}`);
  return { version: 1, period: last.period, month, yearToDate: summarize(byPeriod, soFar), series };
};

/** `null` si datos.gob.ar no responde. */
export const getTradeSummary = async (): Promise<TradeSummary | null> => {
  const series = await cache.get('datos.gob.ar/ica', async () => {
    const rows = parseTrade(
      await HttpClient.get<unknown>(`https://apis.datos.gob.ar/series/api/series/?ids=${IDS}&last=${MONTHS}&format=json`, {
        timeoutMs: 20_000,
      })
    );
    return rows.length > 0 ? rows : null;
  });
  return series && summarizeTrade(series);
};
