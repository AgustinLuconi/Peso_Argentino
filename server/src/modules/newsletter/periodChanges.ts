import { YahooFinanceAdapter } from '../../core/http/YahooFinanceAdapter';
import { DollarHouse, getDollarHistory } from '../dolar/dollarHistory';
import { getBcraSeries } from '../macro/bcraSeries';
import { getCountryRiskRows } from '../macro/MacroService';
import { HistoryService } from '../markets/HistoryService';
import { MERVAL, MERVAL_SYMBOL } from '../markets/merval';
import { ASSET_CATALOG } from '../markets/marketCatalog';

/** Valor de cada cosa al empezar la semana o el mes. Lo que no tiene historial, no figura. */
export interface PeriodBase {
  readonly dollars: ReadonlyMap<string, number>;
  readonly assets: ReadonlyMap<string, number>;
  readonly indices: ReadonlyMap<string, number>;
  readonly reserves: number | null;
  readonly countryRisk: number | null;
}

interface Point {
  readonly date: string;
  readonly value: number;
}

/** Un dato más viejo que esto respecto de la fecha buscada no representa el inicio del período. */
const MAX_GAP_DAYS = 7;

export const valueAt = (points: readonly Point[] | null, day: string): number | null => {
  const found = points?.filter((p) => p.date <= day).at(-1);
  if (!found || Date.parse(day) - Date.parse(found.date) > MAX_GAP_DAYS * 86_400_000) return null;
  return found.value;
};

/** Un salto así entre dos fechas cercanas suele ser una división de acciones sin ajustar. */
export const changeSince = (value: number, base: number | null | undefined): number | null => {
  if (!base) return null;
  const ratio = value / base;
  return ratio > 1.8 || ratio < 0.55 ? null : (ratio - 1) * 100;
};

const HOUSE_TYPES: readonly (readonly [DollarHouse, string])[] = [
  ['oficial', 'oficial'],
  ['mayorista', 'mayorista'],
  ['bolsa', 'mep'],
  ['contadoconliqui', 'ccl'],
  ['blue', 'blue'],
  ['cripto', 'cripto'],
];

const INDEX_SYMBOLS = [
  [MERVAL, MERVAL_SYMBOL],
  ['S&P 500', '^GSPC'],
  ['Nasdaq 100', '^NDX'],
] as const;

const collect = async <T>(items: readonly T[], load: (item: T) => Promise<readonly [string, number | null]>) => {
  const entries = await Promise.all(items.map(load));
  return new Map(entries.filter((e): e is readonly [string, number] => e[1] !== null));
};

export const loadPeriodBase = async (since: string, tickers: readonly string[]): Promise<PeriodBase> => {
  const definitions = ASSET_CATALOG.filter((d) => d.category === 'panel-lider' || tickers.includes(d.ticker));
  const [dollars, indices, reserves, countryRisk] = await Promise.all([
    collect(HOUSE_TYPES, async ([house, type]) => {
      const rows = await getDollarHistory(house);
      return [type, valueAt(rows?.map((r) => ({ date: r.date, value: r.sell })) ?? null, since)];
    }),
    collect(INDEX_SYMBOLS, async ([name, symbol]) => {
      const quote = await YahooFinanceAdapter.getQuote(symbol);
      return [name, valueAt(quote?.rows.map((r) => ({ date: r.date, value: r.close })) ?? null, since)];
    }),
    getBcraSeries('reserves', 60).then((rows) => valueAt(rows, since)),
    getCountryRiskRows().then((rows) => valueAt(rows, since)),
  ]);

  // De a uno: data912 limita las consultas por minuto
  const assets = new Map<string, number>();
  for (const def of definitions) {
    const own = await HistoryService.load(def);
    const yahoo = own.length === 0 && def.yahoo ? await YahooFinanceAdapter.getQuote(def.yahoo) : null;
    const scale = def.yahooScale ?? 1;
    const rows = own.length > 0 ? own : (yahoo?.rows ?? []).map((r) => ({ date: r.date, close: r.close * scale }));
    const base = valueAt(rows.map((r) => ({ date: r.date, value: r.close })), since);
    if (base !== null) assets.set(def.ticker, base);
  }
  return { dollars, indices, assets, reserves, countryRisk };
};
