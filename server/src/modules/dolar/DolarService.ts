import { globalCache } from '../../core/cache/MemoryCache';
import { QuotesHistoryRepository, QuoteHistoryPoint } from '../../core/database/repositories/QuotesHistoryRepository';
import { HttpClient } from '../../core/http/HttpClient';
import { getPanel, PanelQuote } from '../markets/marketSources';
import { changeFrom, DollarHouse, DollarRow, getDollarHistory, isReliable, localDay } from './dollarHistory';

export interface DollarQuoteDto {
  readonly type: string;
  readonly name: string;
  readonly buyPrice: number;
  readonly sellPrice: number;
  readonly spread: number;
  readonly spreadPercent: number;
  readonly breachPercent: number;
  /** Contra el día anterior, en porcentaje. `null` si no se conoce el valor anterior. */
  readonly variation24h: number | null;
  /** Ventas de los últimos días, con la de hoy al final. */
  readonly sparkline: readonly number[];
  readonly updatedAt: string;
  readonly source: string;
  /** Calculado con el precio del AL30, porque la cotización publicada no era confiable. Tiene un solo precio. */
  readonly isImplied: boolean;
}

interface DolarApiItem {
  readonly casa: string;
  readonly compra: number | null;
  readonly venta: number;
  readonly fechaActualizacion?: string;
}

const HOUSES: readonly (readonly [DollarHouse, type: string, name: string])[] = [
  ['oficial', 'oficial', 'Dólar Oficial (BNA)'],
  ['blue', 'blue', 'Dólar Libre / Blue'],
  ['bolsa', 'mep', 'Dólar MEP (Bolsa AL30)'],
  ['contadoconliqui', 'ccl', 'Contado con Liquidación (CCL)'],
  ['tarjeta', 'tarjeta', 'Dólar Tarjeta / Turista'],
  ['cripto', 'cripto', 'Dólar Cripto (USDT/ARS)'],
  ['mayorista', 'mayorista', 'Dólar Mayorista (A3500)'],
];

const round = (n: number) => Number(n.toFixed(2));

/** Dólar que surge de comprar el AL30 en pesos y venderlo en dólares. */
export const impliedDollar = (bonds: ReadonlyMap<string, PanelQuote>, suffix: 'D' | 'C') => {
  const local = bonds.get('AL30');
  const foreign = bonds.get(`AL30${suffix}`);
  if (!local || !foreign) return null;
  const change =
    local.change !== null && foreign.change !== null
      ? ((1 + local.change / 100) / (1 + foreign.change / 100) - 1) * 100
      : null;
  return { price: local.price / foreign.price, change };
};

export const buildQuotes = (
  items: readonly DolarApiItem[],
  histories: ReadonlyMap<DollarHouse, readonly DollarRow[] | null>,
  bonds: ReadonlyMap<string, PanelQuote>,
  now: Date
): DollarQuoteDto[] => {
  const official = items.find((i) => i.casa === 'oficial')?.venta;
  return HOUSES.flatMap(([house, type, name]): DollarQuoteDto[] => {
    const item = items.find((i) => i.casa === house);
    if (!item || !(item.venta > 0)) return [];

    const updated = item.fechaActualizacion ? new Date(item.fechaActualizacion) : now;
    const at = Number.isNaN(updated.getTime()) ? now : updated;
    const day = localDay(at);
    const history = histories.get(house) ?? null;

    const isExchange = house === 'bolsa' || house === 'contadoconliqui';
    const isBad = isExchange && (!item.compra || !isReliable(item.compra, item.venta));
    const implied = isBad ? impliedDollar(bonds, house === 'bolsa' ? 'D' : 'C') : null;
    if (isBad && !implied) return [];

    const sell = round(implied?.price ?? item.venta);
    const buy = round(implied?.price ?? (item.compra || item.venta));
    const change = implied ? implied.change : changeFrom(history, sell, day);
    return [
      {
        type,
        name,
        buyPrice: buy,
        sellPrice: sell,
        spread: round(sell - buy),
        spreadPercent: round(((sell - buy) / buy) * 100),
        breachPercent: official && house !== 'oficial' ? round((sell / official - 1) * 100) : 0,
        variation24h: change === null ? null : round(change),
        sparkline: [...(history ?? []).filter((r) => r.date < day).slice(-9).map((r) => r.sell), sell],
        updatedAt: at.toLocaleString('es-AR', {
          day: '2-digit',
          month: '2-digit',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
          timeZone: 'America/Argentina/Buenos_Aires',
        }),
        source: implied ? 'data912 (AL30)' : 'DolarApi',
        isImplied: implied !== null,
      },
    ];
  });
};

export class DolarService {
  private static readonly TTL_MS = 30 * 1000;

  /** Lanza un error si DolarApi no responde. */
  static async getQuotes(): Promise<readonly DollarQuoteDto[]> {
    return globalCache.getOrSet(
      'dolar_quotes_v2',
      async () => {
        const [items, panel, ...histories] = await Promise.all([
          HttpClient.get<readonly DolarApiItem[]>('https://dolarapi.com/v1/dolares', { timeoutMs: 8000 }),
          getPanel('arg_bonds'),
          ...HOUSES.map(([house]) => getDollarHistory(house)),
        ]);
        const quotes = buildQuotes(
          items,
          new Map(HOUSES.map(([house], i) => [house, histories[i]])),
          panel?.data ?? new Map(),
          new Date()
        );
        if (quotes.length > 0) await QuotesHistoryRepository.saveSnapshot(quotes);
        return quotes;
      },
      DolarService.TTL_MS
    );
  }

  static async getHistory(type: string, limit: number = 30, timeframe?: string): Promise<readonly QuoteHistoryPoint[]> {
    return await QuotesHistoryRepository.getHistory(type, limit, timeframe);
  }
}
