import { globalCache } from '../../core/cache/MemoryCache';
import { YahooFinanceAdapter, YahooQuote } from '../../core/http/YahooFinanceAdapter';
import { computeBondMetrics, SOVEREIGN_BONDS } from './bondMath';
import { isStale, lastSessionOf, MERVAL, MERVAL_SYMBOL, MERVAL_USD, SESSION_SYMBOLS, withoutRepeats } from './merval';
import { computeHistoryMetrics, HistoryMetrics, NO_HISTORY } from './historyMetrics';
import { getDollarHistory } from '../dolar/dollarHistory';
import { buildPriceHistory, PricePoint } from './priceHistory';
import { HistoryService } from './HistoryService';
import { ASSET_CATALOG, AssetDefinition, MarketCategory } from './marketCatalog';
import { getCurrencies, getLetras, getPanel, HistoryRow, LetraQuote } from './marketSources';
import { getSectorContext, SectorContext } from './sectorContext';

export type { MarketCategory } from './marketCatalog';

export type PriceSource = 'data912' | 'Yahoo Finance' | 'ArgentinaDatos' | 'DolarApi';

export interface MarketAssetDto extends HistoryMetrics {
  readonly ticker: string;
  readonly name: string;
  readonly category: MarketCategory;
  readonly currency: 'ARS' | 'USD';
  readonly unit?: 'percent';
  /** `null` cuando ninguna fuente tiene el dato. Nunca se completa con un valor fijo. */
  readonly price: number | null;
  readonly variation24h: number | null;
  readonly source: PriceSource | null;
  readonly asOf: string | null;
  readonly maturityDate?: string;
  readonly legislation?: 'ARGENTINA' | 'NEW_YORK';
  readonly tirPercent?: number;
  readonly parityPercent?: number;
  readonly modifiedDurationYears?: number;
  readonly couponPercent?: number;
  readonly tna?: number;
  readonly tem?: number;
  readonly tea?: number;
}

export interface MarketIndexDto {
  readonly name: string;
  readonly value: number | null;
  readonly currency: 'ARS' | 'USD' | null;
  readonly variation24h: number | null;
  readonly asOf: string | null;
}

export interface MarketsOverviewResponse {
  /** Permite que la web distinga esta respuesta de la anterior, que traía valores fijos. */
  readonly version: 2;
  readonly indices: readonly MarketIndexDto[];
  readonly assets: readonly MarketAssetDto[];
  readonly pendingHistory: number;
  /** Día de la última rueda en Buenos Aires, AAAA-MM-DD. `null` si no se pudo saber. */
  readonly lastSession: string | null;
  readonly lastUpdated: string;
}

export interface AssetAnalysisDto extends MarketAssetDto {
  readonly context: SectorContext | null;
  /** Cierres diarios del último año, para el gráfico. */
  readonly history: readonly PricePoint[];
}

interface Price {
  readonly price: number;
  readonly change: number | null;
  readonly source: PriceSource;
  readonly asOf: string;
}

const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const toLocalDate = (iso: string) => iso.split('-').reverse().join('/');
const percentChange = (value: number, base: number) => Number(((value / base - 1) * 100).toFixed(2));

const fromYahoo = (def: AssetDefinition, quote: YahooQuote | undefined): (Price & { rows: HistoryRow[] }) | null => {
  if (!quote) return null;
  // Las tasas del Tesoro no informan una moneda útil
  if (def.unit !== 'percent' && def.yahooCurrency && quote.currency !== def.yahooCurrency) return null;
  const scale = def.yahooScale ?? 1;
  return {
    price: quote.price * scale,
    change: quote.previousClose ? percentChange(quote.price, quote.previousClose) : null,
    source: 'Yahoo Finance',
    asOf: quote.asOf,
    rows: quote.rows.map((r) => ({ date: r.date, close: r.close * scale, high: r.high * scale, low: r.low * scale })),
  };
};

export const buildIndices = (yahoo: ReadonlyMap<string, YahooQuote>, now: Date = new Date()): MarketIndexDto[] => {
  /** Un índice que dejó de actualizarse no se muestra: parecería el valor de hoy. */
  const fresh = (symbol: string) => {
    const q = yahoo.get(symbol);
    const quote = q && symbol === MERVAL_SYMBOL ? withoutRepeats(q) : q;
    return quote && !isStale(quote.asOf, now) ? quote : undefined;
  };
  const index = (name: string, symbol: string): MarketIndexDto => {
    const q = fresh(symbol);
    return {
      name,
      value: q?.price ?? null,
      // Los índices se miden en puntos
      currency: null,
      variation24h: q?.previousClose ? percentChange(q.price, q.previousClose) : null,
      asOf: q?.asOf ?? null,
    };
  };

  // CCL implícito en Galicia: 10 acciones locales equivalen a 1 ADR
  const merval = fresh(MERVAL_SYMBOL);
  const local = fresh('GGAL.BA');
  const adr = fresh('GGAL');
  const inDollars =
    merval && local?.currency === 'ARS' && adr?.currency === 'USD' ? merval.price / ((local.price * 10) / adr.price) : null;
  const previous =
    merval?.previousClose && local?.previousClose && adr?.previousClose
      ? merval.previousClose / ((local.previousClose * 10) / adr.previousClose)
      : null;

  return [
    index(MERVAL, MERVAL_SYMBOL),
    {
      name: MERVAL_USD,
      value: inDollars,
      currency: 'USD',
      variation24h: inDollars && previous ? percentChange(inDollars, previous) : null,
      asOf: merval?.asOf ?? null,
    },
    index('S&P 500', '^GSPC'),
    index('Nasdaq 100', '^NDX'),
  ];
};

const INDEX_SYMBOLS = [MERVAL_SYMBOL, ...SESSION_SYMBOLS, 'GGAL', '^GSPC', '^NDX'];

const letraToAsset = (l: LetraQuote, asOf: string): MarketAssetDto => {
  const [year, month] = l.maturity.split('-').map(Number);
  return {
    ...NO_HISTORY,
    ticker: l.ticker,
    name: `${l.ticker.startsWith('S') ? 'Lecap' : 'Boncap'} ${MONTHS[month - 1]} ${year}`,
    category: 'bonos-pesos',
    currency: 'ARS',
    price: l.price,
    variation24h: l.change,
    source: 'ArgentinaDatos',
    asOf,
    maturityDate: toLocalDate(l.maturity),
    tna: l.tna,
    tem: l.tem,
    tea: l.tea,
  };
};

export class MarketsService {
  private static readonly TTL_MS = 60 * 1000;

  static getMarketOverview(): Promise<MarketsOverviewResponse> {
    return globalCache.getOrSet('markets_overview_v4', () => this.buildOverview(), this.TTL_MS);
  }

  private static async buildOverview(): Promise<MarketsOverviewResponse> {
    const [stocks, cedears, bonds, adrs, usStocks, letras, currencies] = await Promise.all([
      getPanel('arg_stocks'),
      getPanel('arg_cedears'),
      getPanel('arg_bonds'),
      getPanel('usa_adrs'),
      getPanel('usa_stocks'),
      getLetras(),
      getCurrencies(),
    ]);
    const panels = { arg_stocks: stocks, arg_cedears: cedears, arg_bonds: bonds, usa_adrs: adrs, usa_stocks: usStocks };

    const primary = new Map<string, Price>();
    for (const def of ASSET_CATALOG) {
      if (def.data912) {
        const panel = panels[def.data912.panel];
        const quote = panel?.data.get(def.data912.symbol);
        if (panel && quote) {
          primary.set(def.ticker, { price: quote.price, change: quote.change, source: 'data912', asOf: panel.asOf });
        }
      } else if (def.fx) {
        const sell = currencies?.data.get(def.fx.code);
        if (currencies && sell) {
          primary.set(def.ticker, { price: sell * def.fx.units, change: null, source: 'DolarApi', asOf: currencies.asOf });
        }
      }
    }

    // A Yahoo se le pide solo lo que falta, y lo que no tiene historial en data912
    const yahooSymbols = ASSET_CATALOG.flatMap((d) => (d.yahoo && (!primary.has(d.ticker) || !d.history) ? [d.yahoo] : []));
    const yahoo = await YahooFinanceAdapter.getQuotes([...INDEX_SYMBOLS, ...yahooSymbols]);

    await HistoryService.restore();
    const assets = ASSET_CATALOG.map((def) => {
      const backup = def.yahoo ? fromYahoo(def, yahoo.get(def.yahoo)) : null;
      const quote = primary.get(def.ticker) ?? backup;
      const own = HistoryService.peek(def);
      return this.toAsset(def, quote, own.length > 0 ? own : backup?.rows ?? []);
    });

    void HistoryService.warm(ASSET_CATALOG);

    const today = new Date().toISOString().slice(0, 10);
    return {
      version: 2,
      indices: buildIndices(yahoo),
      assets: [
        ...assets,
        ...(letras?.data ?? [])
          .filter((l) => l.maturity > today)
          .sort((a, b) => a.maturity.localeCompare(b.maturity))
          .map((l) => letraToAsset(l, letras?.asOf ?? new Date().toISOString())),
      ],
      lastSession: lastSessionOf(SESSION_SYMBOLS.map((s) => yahoo.get(s)), new Date()),
      pendingHistory: HistoryService.pending(ASSET_CATALOG),
      lastUpdated: new Date().toISOString(),
    };
  }

  private static toAsset(def: AssetDefinition, quote: Price | null, rows: readonly HistoryRow[]): MarketAssetDto {
    const sovereign = SOVEREIGN_BONDS.find((b) => `${b.ticker}D` === def.ticker);
    const metrics = sovereign && quote ? computeBondMetrics(sovereign.year, quote.price) : null;
    return {
      ...(quote ? computeHistoryMetrics(rows, quote.price) : NO_HISTORY),
      ticker: def.ticker,
      name: def.name,
      category: def.category,
      currency: def.currency,
      unit: def.unit,
      price: quote?.price ?? null,
      variation24h: quote?.change ?? null,
      source: quote?.source ?? null,
      asOf: quote?.asOf ?? null,
      maturityDate: def.maturity ? toLocalDate(def.maturity) : undefined,
      legislation: def.law,
      tirPercent: metrics?.tir,
      parityPercent: metrics?.parity,
      modifiedDurationYears: metrics?.modifiedDuration,
      couponPercent: metrics?.currentCoupon,
    };
  }

  /** `null` si el activo no está en el catálogo. */
  static async getAssetAnalysis(ticker: string): Promise<AssetAnalysisDto | null> {
    const wanted = ticker.trim().toUpperCase();
    const asset = (await this.getMarketOverview()).assets.find((a) => a.ticker.toUpperCase() === wanted);
    if (!asset) return null;

    const def = ASSET_CATALOG.find((d) => d.ticker === asset.ticker);
    const isInPesos = asset.currency === 'ARS' && asset.unit !== 'percent';
    const [own, ccl] = await Promise.all([
      def ? HistoryService.load(def) : [],
      isInPesos ? getDollarHistory('contadoconliqui') : null,
    ]);
    const backup = def?.yahoo && own.length === 0 ? fromYahoo(def, (await YahooFinanceAdapter.getQuote(def.yahoo)) ?? undefined) : null;
    const rows = own.length > 0 ? own : (backup?.rows ?? []);
    const metrics = asset.price !== null && rows.length > 0 ? computeHistoryMetrics(rows, asset.price) : {};
    return {
      ...asset,
      ...metrics,
      context: getSectorContext(asset.ticker, asset.category),
      history: asset.price === null ? [] : buildPriceHistory(rows, asset.price, ccl),
    };
  }
}
