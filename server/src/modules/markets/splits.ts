import type { HistoryRow } from './marketSources';

interface Split {
  /** Primera rueda con el precio nuevo, AAAA-MM-DD. */
  readonly date: string;
  /** Cuántas acciones nuevas por cada una anterior. */
  readonly ratio: number;
}

/** Splits y cambios de ratio confirmados que la fuente no ajusta. La clave es la de HistoryService. */
const SPLITS: Readonly<Record<string, Split>> = {
  // https://www.ambito.com/finanzas/ypf-concreta-un-split-101-sus-acciones-que-cambia-hoy-los-inversores-n6306556
  'stocks/YPFD': { date: '2026-08-03', ratio: 10 },
  // De $ 16.400 a $ 1.680 en una rueda, con el mismo valor de mercado: https://www.rava.com/cotizaciones/historico/mirg/2026/08/19/
  'stocks/MIRG': { date: '2026-08-03', ratio: 10 },
  // Cambio de ratio de 20 a 60: https://www.rankia.com.ar/blog/cedear/6752496-listado-ratio-conversion-cedear-argentina
  'cedears/SPY': { date: '2026-05-29', ratio: 3 },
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
