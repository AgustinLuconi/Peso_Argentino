import { LastGood } from '../../core/cache/LastGood';
import { HttpClient } from '../../core/http/HttpClient';

/** Nombres de cada dólar en DolarApi y ArgentinaDatos. */
export type DollarHouse = 'oficial' | 'mayorista' | 'bolsa' | 'contadoconliqui' | 'blue' | 'cripto' | 'tarjeta';

export interface DollarRow {
  /** AAAA-MM-DD */
  readonly date: string;
  readonly sell: number;
}

export interface BreachRow {
  readonly date: string;
  readonly official: number;
  readonly ccl: number;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const positive = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);

/** Con pocas operaciones la punta vendedora queda en cualquier precio. Más de 5% de diferencia no es confiable. */
export const isReliable = (buy: number, sell: number): boolean => sell >= buy && sell / buy <= 1.05;

export const localDay = (date: Date): string =>
  date.toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

/** Las cotizaciones de bolsa necesitan operaciones: se descartan los días en que la diferencia es absurda. */
export const parseDollarRows = (raw: unknown, house: DollarHouse): DollarRow[] => {
  if (!Array.isArray(raw)) return [];
  const isExchange = house === 'bolsa' || house === 'contadoconliqui';
  return raw
    .flatMap((row: unknown) => {
      if (!isRecord(row) || typeof row.fecha !== 'string') return [];
      const sell = positive(row.venta);
      const buy = positive(row.compra);
      if (!sell || (isExchange && buy && !isReliable(buy, sell))) return [];
      return [{ date: row.fecha.slice(0, 10), sell }];
    })
    .sort((a, b) => a.date.localeCompare(b.date));
};

const cache = new LastGood<DollarRow[]>(3 * 60 * 60 * 1000, 3 * 24 * 60 * 60 * 1000);

/** Historial diario completo de ArgentinaDatos. */
export const getDollarHistory = (house: DollarHouse): Promise<DollarRow[] | null> =>
  cache.get(`dolar/${house}`, async () => {
    const url = `https://api.argentinadatos.com/v1/cotizaciones/dolares/${house}`;
    const rows = parseDollarRows(await HttpClient.get<unknown>(url, { timeoutMs: 15_000 }), house);
    return rows.length > 0 ? rows : null;
  });

/** Un dato más viejo que esto no sirve como "día anterior". */
const MAX_GAP_DAYS = 7;

/** Variación contra el último día anterior a `day`, en porcentaje. */
export const changeFrom = (rows: readonly DollarRow[] | null, sell: number, day: string): number | null => {
  const previous = rows?.filter((r) => r.date < day).at(-1);
  if (!previous || Date.parse(day) - Date.parse(previous.date) > MAX_GAP_DAYS * 86_400_000) return null;
  return (sell / previous.sell - 1) * 100;
};

/** Une ambas series por fecha. Pasado el último año deja un dato por semana, para que la respuesta sea liviana. */
export const joinBreach = (
  official: readonly DollarRow[],
  ccl: readonly DollarRow[],
  now: Date = new Date()
): BreachRow[] => {
  const officialByDate = new Map(official.map((r) => [r.date, r.sell]));
  const recentFrom = localDay(new Date(now.getTime() - 370 * 86_400_000));
  let lastKept = 0;
  return ccl.flatMap((r) => {
    const base = officialByDate.get(r.date);
    if (!base) return [];
    const time = Date.parse(r.date);
    if (r.date < recentFrom && time - lastKept < 7 * 86_400_000) return [];
    lastKept = time;
    return [{ date: r.date, official: base, ccl: r.sell }];
  });
};

export const getBreachHistory = async (): Promise<BreachRow[] | null> => {
  const [official, ccl] = await Promise.all([getDollarHistory('oficial'), getDollarHistory('contadoconliqui')]);
  const rows = official && ccl ? joinBreach(official, ccl) : [];
  return rows.length > 0 ? rows : null;
};
