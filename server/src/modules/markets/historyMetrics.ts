import { HistoryRow } from './marketSources';

export interface HistoryMetrics {
  readonly variationMonth: number | null;
  readonly variationYear: number | null;
  readonly high52w: number | null;
  readonly low52w: number | null;
  readonly rsi14: number | null;
}

export const NO_HISTORY: HistoryMetrics = {
  variationMonth: null,
  variationYear: null,
  high52w: null,
  low52w: null,
  rsi14: null,
};

const DAY_MS = 86_400_000;
const time = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** RSI de Wilder. Necesita al menos 15 cierres. */
export const calculateRsi14 = (closes: readonly number[]): number | null => {
  const period = 14;
  if (closes.length <= period) return null;
  let gain = 0;
  let loss = 0;
  for (let i = 1; i < closes.length; i++) {
    const diff = closes[i] - closes[i - 1];
    const up = Math.max(diff, 0);
    const down = Math.max(-diff, 0);
    if (i <= period) {
      gain += up / period;
      loss += down / period;
    } else {
      gain = (gain * (period - 1) + up) / period;
      loss = (loss * (period - 1) + down) / period;
    }
  }
  if (gain === 0 && loss === 0) return 50;
  if (loss === 0) return 100;
  return Number((100 - 100 / (1 + gain / loss)).toFixed(1));
};

/**
 * Descarta lo anterior a un salto mayor que 1,8 veces entre dos ruedas: casi siempre
 * es un split sin ajustar, y daría una variación falsa.
 */
const afterLastBreak = (rows: readonly HistoryRow[]): readonly HistoryRow[] => {
  for (let i = rows.length - 1; i > 0; i--) {
    const ratio = rows[i].close / rows[i - 1].close;
    if (ratio > 1.8 || ratio < 1 / 1.8) return rows.slice(i);
  }
  return rows;
};

/** Ruedas que se pueden comparar con el precio actual. Vacía si el historial es viejo o está en otra escala. */
export const usableRows = (allRows: readonly HistoryRow[], price: number, now: Date): readonly HistoryRow[] => {
  const today = now.getTime();
  const rows = afterLastBreak(allRows.filter((r) => time(r.date) >= today - 400 * DAY_MS));
  const last = rows[rows.length - 1];
  return !last || today - time(last.date) > 15 * DAY_MS || Math.abs(price / last.close - 1) > 0.4 ? [] : rows;
};

export const computeHistoryMetrics = (
  allRows: readonly HistoryRow[],
  price: number,
  now: Date = new Date()
): HistoryMetrics => {
  const today = now.getTime();
  const rows = usableRows(allRows, price, now);
  if (rows.length === 0) return NO_HISTORY;

  const variationSince = (days: number): number | null => {
    const target = today - days * DAY_MS;
    let base: HistoryRow | undefined;
    for (const row of rows) if (time(row.date) <= target) base = row;
    if (!base || target - time(base.date) > 15 * DAY_MS) return null;
    return Number(((price / base.close - 1) * 100).toFixed(2));
  };

  const year = rows.filter((r) => time(r.date) >= today - 365 * DAY_MS);
  const coversYear = time(rows[0].date) <= today - 350 * DAY_MS;

  return {
    variationMonth: variationSince(30),
    variationYear: variationSince(365),
    high52w: coversYear ? Math.max(price, ...year.map((r) => r.high)) : null,
    low52w: coversYear ? Math.min(price, ...year.map((r) => r.low)) : null,
    rsi14: calculateRsi14(rows.slice(-200).map((r) => r.close)),
  };
};
