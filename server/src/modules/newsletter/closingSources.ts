import { HttpClient } from '../../core/http/HttpClient';

export interface DollarQuote {
  readonly buy: number;
  readonly sell: number;
  /** Variación de la venta contra el día anterior, en porcentaje. */
  readonly change: number | null;
}

/** Último valor publicado de una serie y el anterior. */
export interface SeriesPoint {
  readonly value: number;
  readonly previous: number | null;
  /** AAAA-MM-DD */
  readonly date: string;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const positive = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export const localDay = (date: Date): string =>
  date.toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });

const daysBefore = (day: string, count: number): string =>
  new Date(Date.parse(`${day}T12:00:00Z`) - count * 86_400_000).toISOString().slice(0, 10);

/** Con pocas operaciones la punta vendedora queda en cualquier precio. Más de 5% de diferencia no es confiable. */
const isReliable = (buy: number, sell: number) => sell >= buy && sell / buy <= 1.05;

const previousSell = async (house: string, day: string): Promise<number | null> => {
  // Feriados y fines de semana pueden no tener archivo: se retrocede hasta encontrar uno
  for (let back = 1; back <= 5; back++) {
    const path = daysBefore(day, back).replaceAll('-', '/');
    try {
      const raw = await HttpClient.get<unknown>(
        `https://api.argentinadatos.com/v1/cotizaciones/dolares/${house}/${path}`,
        { timeoutMs: 6000 }
      );
      if (!isRecord(raw)) return null;
      const [buy, sell] = [positive(raw.compra), positive(raw.venta)];
      return buy && sell && isReliable(buy, sell) ? sell : null;
    } catch (error) {
      if (!errorText(error).includes('HTTP 404')) return null;
    }
  }
  return null;
};

export const DOLLAR_HOUSES = ['oficial', 'mayorista', 'bolsa', 'contadoconliqui', 'blue', 'cripto'] as const;
export type DollarHouse = (typeof DOLLAR_HOUSES)[number];

/** Cotizaciones de DolarApi, comparadas con el día anterior en ArgentinaDatos. Descarta las poco confiables. */
export const getDollars = async (): Promise<Map<DollarHouse, DollarQuote>> => {
  const quotes = new Map<DollarHouse, DollarQuote>();
  try {
    const raw = await HttpClient.get<unknown>('https://dolarapi.com/v1/dolares', { timeoutMs: 8000 });
    if (!Array.isArray(raw)) return quotes;
    await Promise.all(
      DOLLAR_HOUSES.map(async (house) => {
        const row: unknown = raw.find((r) => isRecord(r) && r.casa === house);
        if (!isRecord(row)) return;
        const [buy, sell] = [positive(row.compra), positive(row.venta)];
        if (!buy || !sell || !isReliable(buy, sell)) return;
        const updated = new Date(String(row.fechaActualizacion));
        const day = localDay(Number.isNaN(updated.getTime()) ? new Date() : updated);
        const previous = await previousSell(house, day);
        quotes.set(house, { buy, sell, change: previous ? (sell / previous - 1) * 100 : null });
      })
    );
  } catch (error) {
    console.warn('[closingSources] dólar:', errorText(error));
  }
  return quotes;
};

export const parseBcraSeries = (raw: unknown): SeriesPoint | null => {
  if (!isRecord(raw) || !Array.isArray(raw.results)) return null;
  const first: unknown = raw.results[0];
  if (!isRecord(first) || !Array.isArray(first.detalle)) return null;
  const points = first.detalle
    .flatMap((d: unknown) =>
      isRecord(d) && typeof d.fecha === 'string' && typeof d.valor === 'number' ? [{ date: d.fecha, value: d.valor }] : []
    )
    .sort((a, b) => b.date.localeCompare(a.date));
  return points.length > 0 ? { ...points[0], previous: points[1]?.value ?? null } : null;
};

/** Series oficiales: https://api.bcra.gob.ar/estadisticas/v4.0/monetarias */
const BCRA_IDS = { reserves: 1, deposits30: 12, monthlyInflation: 27, yearlyInflation: 28, tamar: 44 } as const;
export type BcraKey = keyof typeof BCRA_IDS;

export const getBcra = async (): Promise<Partial<Record<BcraKey, SeriesPoint>>> => {
  const result: Partial<Record<BcraKey, SeriesPoint>> = {};
  await Promise.all(
    (Object.keys(BCRA_IDS) as BcraKey[]).map(async (key) => {
      try {
        const url = `https://api.bcra.gob.ar/estadisticas/v4.0/monetarias/${BCRA_IDS[key]}?limit=2`;
        const point = parseBcraSeries(await HttpClient.get<unknown>(url, { timeoutMs: 12_000 }));
        if (point) result[key] = point;
      } catch (error) {
        console.warn(`[closingSources] BCRA ${key}:`, errorText(error));
      }
    })
  );
  return result;
};

export const getCountryRisk = async (): Promise<SeriesPoint | null> => {
  try {
    const raw = await HttpClient.get<unknown>('https://api.argentinadatos.com/v1/finanzas/indices/riesgo-pais', {
      timeoutMs: 10_000,
    });
    if (!Array.isArray(raw)) return null;
    const points = raw.slice(-2).flatMap((r: unknown) => {
      const value = isRecord(r) ? positive(r.valor) : null;
      return isRecord(r) && value && typeof r.fecha === 'string' ? [{ date: r.fecha, value }] : [];
    });
    const last = points[points.length - 1];
    return last ? { ...last, previous: points.length > 1 ? points[0].value : null } : null;
  } catch (error) {
    console.warn('[closingSources] riesgo país:', errorText(error));
    return null;
  }
};

/** Fecha del próximo dato de inflación, en formato AAAA-MM-DD. */
export const getNextInflationDate = async (): Promise<string | null> => {
  try {
    const raw = await HttpClient.get<unknown>('https://api.argly.com.ar/v1/ipc', { timeoutMs: 8000 });
    const next = isRecord(raw) && isRecord(raw.data) ? raw.data.fecha_proximo_informe : null;
    return typeof next === 'string' && /^\d{2}\/\d{2}\/\d{4}$/.test(next) ? next.split('/').reverse().join('-') : null;
  } catch (error) {
    console.warn('[closingSources] calendario IPC:', errorText(error));
    return null;
  }
};
