import { HttpClient } from '../../core/http/HttpClient';

/** Dato junto con el momento en que se obtuvo. */
export interface Dated<T> {
  readonly data: T;
  readonly asOf: string;
}

export interface PanelQuote {
  readonly price: number;
  readonly change: number | null;
}

export interface HistoryRow {
  readonly date: string;
  readonly high: number;
  readonly low: number;
  readonly close: number;
}

export interface LetraQuote {
  readonly ticker: string;
  readonly price: number;
  readonly change: number | null;
  readonly tna: number;
  readonly tem: number;
  readonly tea: number;
  /** AAAA-MM-DD */
  readonly maturity: string;
}

export type Data912Panel = 'arg_stocks' | 'arg_cedears' | 'arg_bonds' | 'usa_adrs' | 'usa_stocks';
export type Data912HistoryKind = 'stocks' | 'cedears' | 'bonds';

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const positive = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
const finite = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);

/** Un precio en cero significa que no hubo operaciones: se descarta, no se muestra. */
export const parsePanel = (raw: unknown): Map<string, PanelQuote> => {
  const quotes = new Map<string, PanelQuote>();
  if (!Array.isArray(raw)) return quotes;
  for (const row of raw) {
    if (!isRecord(row) || typeof row.symbol !== 'string') continue;
    const price = positive(row.c);
    if (price !== null) quotes.set(row.symbol, { price, change: finite(row.pct_change) });
  }
  return quotes;
};

export const parseHistory = (raw: unknown): HistoryRow[] => {
  if (!Array.isArray(raw)) return [];
  const rows: HistoryRow[] = [];
  for (const row of raw) {
    if (!isRecord(row) || typeof row.date !== 'string') continue;
    const close = positive(row.c);
    if (close === null) continue;
    rows.push({ date: row.date.slice(0, 10), close, high: positive(row.h) ?? close, low: positive(row.l) ?? close });
  }
  return rows.sort((a, b) => a.date.localeCompare(b.date));
};

/** Lecaps (S) y Boncaps (T). Deja afuera los bonos con opción de venta anticipada, como TY30P. */
const FIXED_RATE_TICKER = /^[ST]\d{2}[A-Z]\d$/;

export const parseLetras = (raw: unknown): Dated<LetraQuote[]> | null => {
  if (!isRecord(raw) || !Array.isArray(raw.letras)) return null;
  const letras: LetraQuote[] = [];
  for (const row of raw.letras) {
    if (!isRecord(row) || typeof row.ticker !== 'string' || !FIXED_RATE_TICKER.test(row.ticker)) continue;
    const price = positive(row.precioArs);
    const tna = finite(row.tnaPorcentaje);
    const tem = finite(row.temPorcentaje);
    const tea = finite(row.teaPorcentaje);
    if (price === null || tna === null || tem === null || tea === null || typeof row.fechaVencimiento !== 'string') continue;
    letras.push({
      ticker: row.ticker,
      price,
      change: finite(row.variacionPorcentaje),
      tna,
      tem,
      tea,
      maturity: row.fechaVencimiento.slice(0, 10),
    });
  }
  const updated = typeof raw.fechaActualizacion === 'string' ? new Date(raw.fechaActualizacion) : null;
  const asOf = updated && !Number.isNaN(updated.getTime()) ? updated : new Date();
  return { data: letras, asOf: asOf.toISOString() };
};

const FRESH_MS = 60_000;
const MAX_STALE_MS = 24 * 60 * 60 * 1000;

/** Guarda la última respuesta buena. Si la fuente falla la reutiliza hasta un día, con su hora original. */
class LastGood<T> {
  private readonly entries = new Map<string, { readonly at: number; readonly value: Dated<T> }>();

  async get(key: string, load: () => Promise<Dated<T> | null>): Promise<Dated<T> | null> {
    const entry = this.entries.get(key);
    if (entry && Date.now() - entry.at < FRESH_MS) return entry.value;
    try {
      const value = await load();
      if (value) {
        this.entries.set(key, { at: Date.now(), value });
        return value;
      }
    } catch (error) {
      console.warn(`[marketSources] ${key}:`, error instanceof Error ? error.message : error);
    }
    return entry && Date.now() - entry.at < MAX_STALE_MS ? entry.value : null;
  }
}

const panels = new LastGood<Map<string, PanelQuote>>();
const letras = new LastGood<LetraQuote[]>();
const currencies = new LastGood<Map<string, number>>();

/** https://data912.com: datos gratuitos, con demora y sin garantía de disponibilidad. */
export const getPanel = (panel: Data912Panel): Promise<Dated<Map<string, PanelQuote>> | null> =>
  panels.get(`data912/${panel}`, async () => {
    const data = parsePanel(await HttpClient.get<unknown>(`https://data912.com/live/${panel}`, { timeoutMs: 8000 }));
    return data.size > 0 ? { data, asOf: new Date().toISOString() } : null;
  });

export const getData912History = async (kind: Data912HistoryKind, symbol: string): Promise<HistoryRow[]> =>
  parseHistory(
    await HttpClient.get<unknown>(`https://data912.com/historical/${kind}/${encodeURIComponent(symbol)}`, {
      timeoutMs: 20_000,
    })
  );

export const getLetras = (): Promise<Dated<LetraQuote[]> | null> =>
  letras.get('argentinadatos/letras', async () =>
    parseLetras(await HttpClient.get<unknown>('https://api.argentinadatos.com/v1/finanzas/letras', { timeoutMs: 8000 }))
  );

/** Precio de venta en pesos de cada moneda. */
export const getCurrencies = (): Promise<Dated<Map<string, number>> | null> =>
  currencies.get('dolarapi/cotizaciones', async () => {
    const raw = await HttpClient.get<unknown>('https://dolarapi.com/v1/cotizaciones', { timeoutMs: 8000 });
    if (!Array.isArray(raw)) return null;
    const data = new Map<string, number>();
    let asOf = '';
    for (const row of raw) {
      if (!isRecord(row) || typeof row.moneda !== 'string') continue;
      const sell = positive(row.venta);
      if (sell !== null) data.set(row.moneda, sell);
      if (typeof row.fechaActualizacion === 'string' && row.fechaActualizacion > asOf) asOf = row.fechaActualizacion;
    }
    return data.size > 0 ? { data, asOf: asOf || new Date().toISOString() } : null;
  });
