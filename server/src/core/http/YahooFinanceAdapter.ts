import { HttpClient } from './HttpClient';

export interface YahooRow {
  readonly date: string;
  readonly high: number;
  readonly low: number;
  readonly close: number;
}

export interface YahooQuote {
  readonly price: number;
  /** Cierre de la rueda anterior a la del precio. */
  readonly previousClose: number | null;
  /** Moneda informada por Yahoo; `USX` son centavos de dólar. */
  readonly currency: string;
  /** Hora de la última operación. */
  readonly asOf: string;
  readonly rows: readonly YahooRow[];
}

interface ChartResponse {
  chart?: {
    result?: {
      meta?: { currency?: string; regularMarketPrice?: number; regularMarketTime?: number; gmtoffset?: number };
      timestamp?: number[];
      indicators?: { quote?: { close?: (number | null)[]; high?: (number | null)[]; low?: (number | null)[] }[] };
    }[];
  };
}

export const parseYahooChart = (raw: ChartResponse): YahooQuote | null => {
  const result = raw.chart?.result?.[0];
  const meta = result?.meta;
  if (!result || !meta?.regularMarketPrice || !meta.regularMarketTime) return null;

  const offset = meta.gmtoffset ?? 0;
  const dayOf = (seconds: number) => new Date((seconds + offset) * 1000).toISOString().slice(0, 10);
  const quote = result.indicators?.quote?.[0];
  const rows: YahooRow[] = [];
  (result.timestamp ?? []).forEach((seconds, i) => {
    const close = quote?.close?.[i];
    if (!close) return;
    rows.push({ date: dayOf(seconds), close, high: quote?.high?.[i] || close, low: quote?.low?.[i] || close });
  });

  const priceDay = dayOf(meta.regularMarketTime);
  const earlier = rows.filter((r) => r.date < priceDay);
  return {
    price: meta.regularMarketPrice,
    previousClose: earlier[earlier.length - 1]?.close ?? null,
    currency: meta.currency ?? '',
    asOf: new Date(meta.regularMarketTime * 1000).toISOString(),
    rows,
  };
};

const FRESH_MS = 5 * 60 * 1000;
const MAX_STALE_MS = 24 * 60 * 60 * 1000;
const BATCH_SIZE = 6;

/** Yahoo Finance no ofrece una API oficial: se usa como respaldo y para índices, materias primas y cripto. */
export class YahooFinanceAdapter {
  private static readonly HEADERS = {
    'User-Agent':
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36',
    Accept: 'application/json, text/plain, */*',
  };
  private static readonly cache = new Map<string, { readonly at: number; readonly quote: YahooQuote }>();

  /** Precio e historial diario de un año. */
  static async getQuote(symbol: string): Promise<YahooQuote | null> {
    const cached = this.cache.get(symbol);
    if (cached && Date.now() - cached.at < FRESH_MS) return cached.quote;
    try {
      const url = `https://query1.finance.yahoo.com/v8/finance/chart/${encodeURIComponent(symbol)}?interval=1d&range=13mo`;
      const quote = parseYahooChart(await HttpClient.get<ChartResponse>(url, { headers: this.HEADERS, timeoutMs: 6000 }));
      if (quote) {
        this.cache.set(symbol, { at: Date.now(), quote });
        return quote;
      }
    } catch (error) {
      console.warn(`[YahooFinance] ${symbol}:`, error instanceof Error ? error.message : error);
    }
    return cached && Date.now() - cached.at < MAX_STALE_MS ? cached.quote : null;
  }

  static async getQuotes(symbols: readonly string[]): Promise<Map<string, YahooQuote>> {
    const results = new Map<string, YahooQuote>();
    const unique = [...new Set(symbols)];
    for (let i = 0; i < unique.length; i += BATCH_SIZE) {
      const batch = unique.slice(i, i + BATCH_SIZE);
      const quotes = await Promise.all(batch.map((s) => this.getQuote(s)));
      quotes.forEach((q, j) => q && results.set(batch[j], q));
    }
    return results;
  }
}
