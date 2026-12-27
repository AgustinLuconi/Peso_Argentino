import type { HistoryRow } from './marketSources';

interface Split {
  /** Primera rueda con el precio nuevo, AAAA-MM-DD. */
  readonly date: string;
  /** Cuántas acciones nuevas por cada una anterior. */
  readonly ratio: number;
}

/** Splits confirmados que la fuente no ajusta. La clave es la de HistoryService. */
const SPLITS: Readonly<Record<string, Split>> = {
  // https://www.ambito.com/finanzas/ypf-concreta-un-split-101-sus-acciones-que-cambia-hoy-los-inversores-n6306556
  'stocks/YPFD': { date: '2026-08-03', ratio: 10 },
};

/** Lleva los precios anteriores al split a la escala actual. No toca nada si la fuente ya los ajustó. */
export const adjustSplits = (key: string, rows: readonly HistoryRow[]): readonly HistoryRow[] => {
  const split = SPLITS[key];
  const first = split ? rows.findIndex((r) => r.date >= split.date) : -1;
  if (!split || first < 1) return rows;
  const jump = rows[first - 1].close / rows[first].close;
  if (jump < split.ratio * 0.7 || jump > split.ratio * 1.4) return rows;
  return rows.map((r, i) =>
    i < first ? { date: r.date, close: r.close / split.ratio, high: r.high / split.ratio, low: r.low / split.ratio } : r
  );
};
