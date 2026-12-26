import { buildSchedule } from '../markets/bondMath';
import { getPanel, PanelQuote } from '../markets/marketSources';
import { MarketAssetDto, MarketsOverviewResponse, MarketsService } from '../markets/MarketsService';
import {
  BcraKey,
  DollarHouse,
  DollarQuote,
  getBcra,
  getCountryRisk,
  getDollars,
  getNextInflationDate,
  localDay,
  SeriesPoint,
} from './closingSources';

export interface ReportRow {
  readonly label: string;
  readonly note?: string;
  readonly cells: readonly string[];
  /** Variación del día en porcentaje. `undefined`: la sección no lleva esa columna. */
  readonly change?: number | null;
}

export interface ReportSection {
  readonly title: string;
  readonly columns: readonly string[];
  readonly rows: readonly ReportRow[];
  readonly source: string;
}

export interface ClosingReport {
  /** AAAA-MM-DD, hora argentina. */
  readonly day: string;
  readonly subject: string;
  readonly summary: readonly string[];
  readonly sections: readonly ReportSection[];
  readonly agenda: readonly { readonly day: string; readonly event: string }[];
  /** `false` si la bolsa no operó ese día. `null` si no se pudo saber. */
  readonly marketOpened: boolean | null;
}

export interface ClosingData {
  readonly now: Date;
  readonly dollars: ReadonlyMap<DollarHouse, DollarQuote>;
  readonly bonds: ReadonlyMap<string, PanelQuote>;
  readonly markets: Pick<MarketsOverviewResponse, 'indices' | 'assets'>;
  readonly bcra: Partial<Record<BcraKey, SeriesPoint>>;
  readonly countryRisk: SeriesPoint | null;
  readonly nextInflation: string | null;
}

export const formatNumber = (value: number, decimals = 2): string =>
  value.toLocaleString('es-AR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals, useGrouping: true });

const pesos = (v: number, decimals = 2) => `$ ${formatNumber(v, decimals)}`;
const dollars = (v: number, decimals = 2) => `US$ ${formatNumber(v, decimals)}`;
const percent = (v: number, decimals = 2) => `${formatNumber(v, decimals)}%`;
export const shortDay = (day: string) => day.split('-').reverse().slice(0, 2).join('/');
const isoDay = (local: string) => local.split('/').reverse().join('-');
const moved = (change: number) =>
  Math.abs(change) < 0.005 ? 'no se movió' : `${change > 0 ? 'subió' : 'bajó'} ${percent(Math.abs(change))}`;

const DOLLAR_NAMES: readonly (readonly [DollarHouse, string])[] = [
  ['oficial', 'Oficial (Banco Nación)'],
  ['mayorista', 'Mayorista'],
  ['bolsa', 'MEP'],
  ['contadoconliqui', 'Contado con liquidación'],
  ['blue', 'Blue'],
  ['cripto', 'Cripto'],
];

/** Dólar que surge de comprar el AL30 en pesos y venderlo en dólares. Reemplaza una cotización poco confiable. */
const impliedDollar = (bonds: ClosingData['bonds'], suffix: 'D' | 'C') => {
  const local = bonds.get('AL30');
  const foreign = bonds.get(`AL30${suffix}`);
  if (!local || !foreign) return null;
  const change =
    local.change !== null && foreign.change !== null
      ? ((1 + local.change / 100) / (1 + foreign.change / 100) - 1) * 100
      : null;
  return { sell: local.price / foreign.price, change };
};

const priceRow = (asset: MarketAssetDto): ReportRow | null =>
  asset.price === null
    ? null
    : {
        label: asset.name,
        cells: [
          asset.unit === 'percent'
            ? percent(asset.price)
            : asset.currency === 'USD'
              ? dollars(asset.price)
              : pesos(asset.price),
        ],
        // En una tasa, la variación porcentual confunde
        change: asset.unit === 'percent' ? null : asset.variation24h,
      };

const present = <T>(items: readonly (T | null | undefined)[]): T[] => items.filter((i): i is T => i != null);

/** Arma el informe solo con lo que respondió. Lo que falta se omite: nunca se completa con un valor fijo. */
export const buildClosingReport = (data: ClosingData): ClosingReport => {
  const { now, bonds, markets, bcra, countryRisk } = data;
  const day = localDay(now);
  const find = (ticker: string) => markets.assets.find((a) => a.ticker === ticker);
  const index = (name: string) => markets.indices.find((i) => i.name === name);

  const quotes = new Map<DollarHouse, { buy: number | null; sell: number; change: number | null; note?: string }>(data.dollars);
  for (const [house, suffix] of [['bolsa', 'D'], ['contadoconliqui', 'C']] as const) {
    const implied = quotes.has(house) ? null : impliedDollar(bonds, suffix);
    if (implied) quotes.set(house, { ...implied, buy: null, note: 'Calculado con el AL30' });
  }
  const dollarRows = DOLLAR_NAMES.flatMap(([house, label]): ReportRow[] => {
    const q = quotes.get(house);
    return q
      ? [{ label, note: q.note, cells: [q.buy === null ? '' : pesos(q.buy), pesos(q.sell)], change: q.change }]
      : [];
  });

  const bondRows = ['AL30D', 'GD30D', 'AL35D', 'GD35D', 'AE38D', 'AL41D'].flatMap((ticker): ReportRow[] => {
    const b = find(ticker);
    return b && b.price !== null && b.tirPercent !== undefined
      ? [{ label: b.ticker, note: b.name, cells: [dollars(b.price), percent(b.tirPercent)], change: b.variation24h }]
      : [];
  });

  const letras = markets.assets.filter((a) => a.tem !== undefined && a.price !== null && a.maturityDate);
  const letraPicks = [...new Set([0, Math.floor((letras.length - 1) / 2), letras.length - 1])].flatMap((i) => letras[i] ?? []);
  const letraRows = letraPicks.map(
    (l): ReportRow => ({
      label: l.ticker,
      note: `Vence el ${l.maturityDate}`,
      cells: [pesos(l.price ?? 0), percent(l.tem ?? 0)],
      change: l.variation24h,
    })
  );

  const merval = index('S&P Merval en pesos');
  const mervalUsd = index('S&P Merval en dólar CCL');
  const ranked = markets.assets
    .filter((a) => a.category === 'panel-lider' && a.price !== null && a.variation24h !== null)
    .sort((a, b) => (b.variation24h ?? 0) - (a.variation24h ?? 0));
  const best = ranked.slice(0, 3).filter((a) => (a.variation24h ?? 0) > 0);
  const worst = ranked.slice(-3).filter((a) => (a.variation24h ?? 0) < 0);
  const stockRows: ReportRow[] = [
    ...(merval?.value ? [{ label: 'S&P Merval en pesos', cells: [pesos(merval.value, 0)], change: merval.variation24h }] : []),
    ...(mervalUsd?.value ? [{ label: 'S&P Merval en dólares', cells: [dollars(mervalUsd.value, 0)], change: mervalUsd.variation24h }] : []),
    ...[...best, ...worst].map((a) => ({ label: a.ticker, note: a.name, cells: [pesos(a.price ?? 0)], change: a.variation24h })),
  ];

  const official = (label: string, point: SeriesPoint | null | undefined, format: (v: number) => string): ReportRow | null =>
    point
      ? { label, cells: [format(point.value), point.previous === null ? '' : format(point.previous), shortDay(point.date)] }
      : null;
  const macroRows = present([
    official('Reservas del BCRA, en millones', bcra.reserves, (v) => dollars(v, 0)),
    official('Riesgo país, en puntos', countryRisk, (v) => formatNumber(v, 0)),
    official('Inflación mensual', bcra.monthlyInflation, (v) => percent(v, 1)),
    official('Inflación en 12 meses', bcra.yearlyInflation, (v) => percent(v, 1)),
    official('Plazo fijo a 30 días, tasa anual', bcra.deposits30, percent),
    official('Tasa TAMAR, anual', bcra.tamar, percent),
  ]);

  const worldRows = [
    ...['S&P 500', 'Nasdaq 100'].flatMap((name): ReportRow[] => {
      const i = index(name);
      return i?.value ? [{ label: name, cells: [formatNumber(i.value)], change: i.variation24h }] : [];
    }),
    ...present(['US10Y', 'SOJA', 'BRENT', 'ORO', 'BTC'].map((t) => find(t)).map((a) => (a ? priceRow(a) : null))),
  ];

  const sections = [
    { title: 'Dólar', columns: ['Compra', 'Venta', 'Día'], rows: dollarRows, source: 'DolarApi y ArgentinaDatos' },
    { title: 'Bonos en dólares', columns: ['Precio', 'TIR anual', 'Día'], rows: bondRows, source: 'data912. La TIR es cálculo propio' },
    { title: 'Lecaps y Boncaps', columns: ['Precio', 'Tasa mensual', 'Día'], rows: letraRows, source: 'ArgentinaDatos' },
    { title: 'Acciones', columns: ['Último', 'Día'], rows: stockRows, source: 'data912 y Yahoo Finance' },
    { title: 'Reservas, tasas e inflación', columns: ['Último', 'Anterior', 'Fecha'], rows: macroRows, source: 'BCRA y ArgentinaDatos' },
    { title: 'Mundo', columns: ['Último', 'Día'], rows: worldRows, source: 'Yahoo Finance' },
  ].filter((s) => s.rows.length > 0);

  const wholesale = quotes.get('mayorista');
  const ccl = quotes.get('contadoconliqui');
  const mep = quotes.get('bolsa');
  const al30 = find('AL30D');
  const reserves = bcra.reserves;
  const summary = present([
    wholesale && ccl
      ? `El mayorista quedó en ${pesos(wholesale.sell)} y el contado con liquidación en ${pesos(ccl.sell)}: la brecha es de ${percent((ccl.sell / wholesale.sell - 1) * 100, 1)}.`
      : null,
    merval?.variation24h != null ? `El Merval en pesos ${moved(merval.variation24h)}.` : null,
    best[0] && worst.length > 0
      ? `En el panel líder, la que más subió fue ${best[0].name} (${percent(best[0].variation24h ?? 0)}) y la que más bajó, ${worst[worst.length - 1].name} (${percent(Math.abs(worst[worst.length - 1].variation24h ?? 0))}).`
      : null,
    al30?.tirPercent !== undefined
      ? `El AL30 rinde ${percent(al30.tirPercent, 1)} anual en dólares${countryRisk ? `, con el riesgo país en ${formatNumber(countryRisk.value, 0)} puntos` : ''}.`
      : null,
    reserves
      ? `Las reservas del Banco Central eran de ${dollars(reserves.value, 0)} millones al ${shortDay(reserves.date)}${
          reserves.previous !== null && reserves.previous !== reserves.value
            ? `, ${dollars(Math.abs(reserves.value - reserves.previous), 0)} millones ${reserves.value > reserves.previous ? 'más' : 'menos'} que el dato anterior`
            : ''
        }.`
      : null,
  ]);

  const nextPayment = buildSchedule(2030).find((p) => p.date > day);
  const nextLetra = letras.map((l) => ({ day: isoDay(l.maturityDate ?? ''), ticker: l.ticker })).find((l) => l.day > day);
  const agenda = present([
    nextLetra ? { day: nextLetra.day, event: `Vence la ${nextLetra.ticker}` } : null,
    nextPayment ? { day: nextPayment.date, event: 'Pagan intereses y capital el AL30 y el GD30' } : null,
    data.nextInflation && data.nextInflation > day ? { day: data.nextInflation, event: 'El INDEC publica la inflación' } : null,
  ]).sort((a, b) => a.day.localeCompare(b.day));

  const headline = present([
    mep ? `dólar MEP a ${pesos(mep.sell, 0)}` : null,
    countryRisk ? `riesgo país en ${formatNumber(countryRisk.value, 0)}` : null,
  ]).join(' y ');

  return {
    day,
    subject: `Cierre del ${shortDay(day)}${headline ? `: ${headline}` : ''}`,
    summary,
    sections,
    agenda,
    marketOpened: merval?.asOf ? localDay(new Date(merval.asOf)) === day : null,
  };
};

/** `null` si no alcanza la información para un informe útil. */
export const loadClosingReport = async (now: Date = new Date()): Promise<ClosingReport | null> => {
  const [dollarQuotes, panel, markets, bcra, countryRisk, nextInflation] = await Promise.all([
    getDollars(),
    getPanel('arg_bonds'),
    MarketsService.getMarketOverview(),
    getBcra(),
    getCountryRisk(),
    getNextInflationDate(),
  ]);
  const report = buildClosingReport({
    now,
    dollars: dollarQuotes,
    bonds: panel?.data ?? new Map(),
    markets,
    bcra,
    countryRisk,
    nextInflation,
  });
  const titles = report.sections.map((s) => s.title);
  return titles.includes('Dólar') && (titles.includes('Bonos en dólares') || titles.includes('Acciones')) ? report : null;
};
