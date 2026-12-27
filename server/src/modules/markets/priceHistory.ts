import type { DollarRow } from '../dolar/dollarHistory';
import { usableRows } from './historyMetrics';
import type { HistoryRow } from './marketSources';

export interface PricePoint {
  /** AAAA-MM-DD */
  readonly date: string;
  readonly close: number;
  /** El cierre en dólares contado con liquidación de ese día. `null` si no hay cotización cercana o ya está en dólares. */
  readonly closeUsd: number | null;
}

const DAY_MS = 86_400_000;
const time = (date: string) => Date.parse(`${date}T00:00:00Z`);
/** Cubre "1 año" aunque justo ese día no haya habido rueda. */
const WINDOW_DAYS = 372;
const MAX_CCL_GAP_DAYS = 5;

const round = (n: number) => Number(n.toPrecision(6));

/** Cierres del último año. Lista vacía si el historial es viejo o no corresponde al precio actual. */
export const buildPriceHistory = (
  allRows: readonly HistoryRow[],
  price: number,
  ccl: readonly DollarRow[] | null,
  now: Date = new Date()
): PricePoint[] => {
  const rows = usableRows(allRows, price, now).filter((r) => time(r.date) >= now.getTime() - WINDOW_DAYS * DAY_MS);
  let next = 0;
  return rows.map((row) => {
    while (ccl && next < ccl.length && ccl[next].date <= row.date) next++;
    const rate = ccl?.[next - 1];
    const isClose = rate !== undefined && time(row.date) - time(rate.date) <= MAX_CCL_GAP_DAYS * DAY_MS;
    return { date: row.date, close: round(row.close), closeUsd: isClose ? round(row.close / rate.sell) : null };
  });
};
