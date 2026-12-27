import type { YahooQuote } from '../../core/http/YahooFinanceAdapter';
import { localDay } from '../dolar/dollarHistory';

/** MSCI Merval en pesos. Desde el 19/10/2026 reemplaza al S&P Merval (^MERV), que quedó congelado el 16/10. */
export const MERVAL_SYMBOL = '^768692-ARS-STRD';
export const MERVAL = 'MSCI Merval';
export const MERVAL_USD = 'MSCI Merval en dólares CCL';

/** Acciones que operan todos los días: la hora de su último precio dice cuándo hubo rueda. */
export const SESSION_SYMBOLS = ['GGAL.BA', 'YPFD.BA'] as const;

const DAY_MS = 86_400_000;
/** El feriado más largo no llega a una semana. Más viejo que esto, la fuente dejó de actualizarse. */
const MAX_AGE_DAYS = 8;

export const isStale = (asOf: string, now: Date): boolean => now.getTime() - Date.parse(asOf) > MAX_AGE_DAYS * DAY_MS;

const isSame = (a: number, b: number) => Math.abs(a / b - 1) < 1e-6;

/**
 * Yahoo repite el índice los días sin rueda, con la fecha del día. Quita esas repeticiones,
 * para no mostrar "sin cambios" ni una fecha en la que no se operó.
 */
export const withoutRepeats = (quote: YahooQuote): YahooQuote => {
  const rows = quote.rows.filter((r, i) => i === 0 || !isSame(r.close, quote.rows[i - 1].close));
  const last = rows.at(-1);
  if (!last || last.date === quote.rows.at(-1)?.date) return { ...quote, rows };
  return {
    ...quote,
    rows,
    previousClose: rows.at(-2)?.close ?? null,
    // Hora del cierre en Buenos Aires
    asOf: `${last.date}T20:00:00.000Z`,
  };
};

/** Día de la última rueda, AAAA-MM-DD. `null` si no se puede saber. */
export const lastSessionOf = (quotes: readonly (YahooQuote | undefined)[], now: Date): string | null => {
  const times = quotes.flatMap((q) => (q && !isStale(q.asOf, now) ? [q.asOf] : [])).sort();
  const latest = times.at(-1);
  return latest ? localDay(new Date(latest)) : null;
};
