import { LastGood } from '../../core/cache/LastGood';
import { HttpClient } from '../../core/http/HttpClient';

export interface SeriesRow {
  /** AAAA-MM-DD */
  readonly date: string;
  readonly value: number;
}

/** Último valor publicado de una serie y el anterior. */
export interface SeriesPoint {
  readonly value: number;
  readonly previous: number | null;
  /** AAAA-MM-DD */
  readonly date: string;
}

/** Series oficiales: https://api.bcra.gob.ar/estadisticas/v4.0/monetarias */
export const BCRA_SERIES = {
  /** Millones de dólares */
  reserves: 1,
  badlar: 7,
  tm20: 8,
  deposits30: 12,
  /** Millones de pesos. La base es la suma de las tres que siguen. */
  monetaryBase: 15,
  publicCash: 17,
  bankCash: 18,
  bankAccounts: 19,
  monthlyInflation: 27,
  yearlyInflation: 28,
  /** Mediana de expectativas para los próximos 12 meses */
  expectedInflation: 29,
  uva: 31,
  tamar: 44,
  /** Depósitos del sector privado, en millones de dólares */
  privateUsdDeposits: 108,
} as const;
export type BcraKey = keyof typeof BCRA_SERIES;

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;

/** Filas en orden cronológico. */
export const parseBcraRows = (raw: unknown): SeriesRow[] => {
  if (!isRecord(raw) || !Array.isArray(raw.results)) return [];
  const first: unknown = raw.results[0];
  if (!isRecord(first) || !Array.isArray(first.detalle)) return [];
  return first.detalle
    .flatMap((d: unknown) =>
      isRecord(d) && typeof d.fecha === 'string' && typeof d.valor === 'number' && Number.isFinite(d.valor)
        ? [{ date: d.fecha.slice(0, 10), value: d.valor }]
        : []
    )
    .sort((a, b) => a.date.localeCompare(b.date));
};

export const lastPoint = (rows: readonly SeriesRow[] | null): SeriesPoint | null => {
  const last = rows?.[rows.length - 1];
  return last ? { ...last, previous: rows?.[rows.length - 2]?.value ?? null } : null;
};

/** Descarta los valores con fecha futura: la UVA se publica con semanas de anticipación. */
export const untilDay = (rows: readonly SeriesRow[], day: string): SeriesRow[] => rows.filter((r) => r.date <= day);

/** Deja el último valor de cada mes. */
export const toMonthly = (rows: readonly SeriesRow[]): SeriesRow[] => {
  const byMonth = new Map(rows.map((r) => [r.date.slice(0, 7), r]));
  return [...byMonth.values()];
};

const cache = new LastGood<SeriesRow[]>(15 * 60 * 1000, 3 * 24 * 60 * 60 * 1000);

/** Últimos `limit` valores, o `null` si el BCRA no responde. */
export const getBcraSeries = (key: BcraKey, limit: number): Promise<SeriesRow[] | null> =>
  cache.get(`bcra/${key}/${limit}`, async () => {
    const url = `https://api.bcra.gob.ar/estadisticas/v4.0/monetarias/${BCRA_SERIES[key]}?limit=${limit}`;
    const rows = parseBcraRows(await HttpClient.get<unknown>(url, { timeoutMs: 12_000 }));
    return rows.length > 0 ? rows : null;
  });
