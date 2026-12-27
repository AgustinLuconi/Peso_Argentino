import { buildSchedule } from '../markets/bondMath';
import { MarketAssetDto, MarketsOverviewResponse, MarketsService } from '../markets/MarketsService';
import { MERVAL, MERVAL_USD } from '../markets/merval';
import { DolarService, DollarQuoteDto } from '../dolar/DolarService';
import { localDay } from '../dolar/dollarHistory';
import { buildEdition, Edition } from './editions';
import { changeSince, loadPeriodBase, PeriodBase } from './periodChanges';
import { TopicId } from './topics';
import { SeriesPoint } from '../macro/bcraSeries';
import { MacroOverviewDto, MacroService } from '../macro/MacroService';

export interface ReportRow {
  readonly label: string;
  readonly note?: string;
  readonly cells: readonly string[];
  /** Variación del período en porcentaje. */
  readonly change?: number | null;
  /** Tema al que pertenece. La fila se omite si el suscriptor no lo eligió. */
  readonly topic: TopicId;
}

interface Tagged {
  readonly text: string;
  readonly topic: TopicId;
}

export interface ReportSection {
  readonly title: string;
  readonly columns: readonly string[];
  /** Título de la columna de variación. Se muestra solo si alguna fila la tiene. */
  readonly changeTitle?: string;
  readonly rows: readonly ReportRow[];
  readonly source: string;
}

export interface ClosingReport {
  /** AAAA-MM-DD, hora argentina. */
  readonly day: string;
  readonly title: string;
  /** Asunto sin las cifras, que dependen de los temas elegidos. */
  readonly subjectBase: string;
  readonly headline: readonly Tagged[];
  readonly summary: readonly Tagged[];
  readonly sections: readonly ReportSection[];
  readonly agenda: readonly { readonly day: string; readonly event: string; readonly topic: TopicId }[];
  /** `false` si la bolsa no operó ese día. `null` si no se pudo saber. */
  readonly marketOpened: boolean | null;
  /** AAAA-MM-DD. `null` si no se pudo saber. */
  readonly lastSession: string | null;
}

export interface ClosingData {
  readonly edition: Edition;
  /** Valores al inicio de la semana o del mes. `null` en la edición diaria. */
  readonly base: PeriodBase | null;
  readonly dollars: readonly Pick<DollarQuoteDto, 'type' | 'buyPrice' | 'sellPrice' | 'variation24h' | 'isImplied'>[];
  readonly markets: Pick<MarketsOverviewResponse, 'indices' | 'assets' | 'lastSession'>;
  readonly macro: MacroOverviewDto;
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

const DOLLAR_NAMES: readonly (readonly [type: string, label: string])[] = [
  ['oficial', 'Oficial (Banco Nación)'],
  ['mayorista', 'Mayorista'],
  ['mep', 'MEP'],
  ['ccl', 'Contado con liquidación'],
  ['blue', 'Blue'],
  ['cripto', 'Cripto'],
];

const priceRow = (asset: MarketAssetDto, change: number | null, topic: TopicId): ReportRow | null =>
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
        change: asset.unit === 'percent' ? null : change,
        topic,
      };

const present = <T>(items: readonly (T | null | undefined)[]): T[] => items.filter((i): i is T => i != null);

const monthOf = (day: string) =>
  new Date(`${day}T12:00:00Z`).toLocaleDateString('es-AR', { month: 'long', timeZone: 'UTC' });

const WORDS = {
  daily: {
    title: 'El cierre del mercado',
    subject: (day: string) => `Cierre del ${shortDay(day)}`,
    column: 'Día',
    previous: 'Anterior',
    during: '',
    reference: 'el dato anterior',
  },
  weekly: {
    title: 'La semana del mercado',
    subject: (day: string) => `Resumen de la semana al ${shortDay(day)}`,
    column: 'Semana',
    previous: 'Previo',
    during: 'en la semana',
    reference: 'hace una semana',
  },
  monthly: {
    title: 'El mes del mercado',
    subject: (day: string) => `Cierre de ${monthOf(day)}`,
    column: 'Mes',
    previous: 'Previo',
    during: 'en el mes',
    reference: 'al cierre del mes anterior',
  },
} as const;

const ENERGY_TICKERS = ['YPFD', 'PAMP', 'TGSU2', 'VIST (EE.UU.)', 'B (CEDEAR)'] as const;
const WORLD_TICKERS: readonly (readonly [string, TopicId])[] = [
  ['US10Y', 'fed_tasas_usa'],
  ['SOJA', 'commodities_agro_oil'],
  ['MAIZ', 'commodities_agro_oil'],
  ['BRENT', 'commodities_agro_oil'],
  ['ORO', 'commodities_agro_oil'],
  ['BTC', 'wall_street_global'],
];

/** Arma el informe solo con lo que respondió. Lo que falta se omite: nunca se completa con un valor fijo. */
export const buildClosingReport = (data: ClosingData): ClosingReport => {
  const { edition, base, dollars: quotes, markets, macro } = data;
  const { day, kind } = edition;
  const words = WORDS[kind];
  // En las ediciones semanal y mensual, "anterior" es el valor al inicio del período
  const since = (point: SeriesPoint | null, start: number | null): SeriesPoint | null =>
    point && base ? { ...point, previous: start } : point;
  const countryRisk = since(macro.countryRisk, base?.countryRisk ?? null);
  const reserves = since(macro.reserves, base?.reserves ?? null);
  const find = (ticker: string) => markets.assets.find((a) => a.ticker === ticker);
  const index = (name: string) => markets.indices.find((i) => i.name === name);

  const quote = (type: string) => quotes.find((q) => q.type === type);

  const quoteChange = (q: { type: string; sellPrice: number; variation24h: number | null }) =>
    base ? changeSince(q.sellPrice, base.dollars.get(q.type)) : q.variation24h;
  const assetChange = (a: MarketAssetDto) =>
    base ? (a.price === null ? null : changeSince(a.price, base.assets.get(a.ticker))) : a.variation24h;
  const indexChange = (i: { name: string; value: number | null; variation24h: number | null }) =>
    base ? (i.value === null ? null : changeSince(i.value, base.indices.get(i.name))) : i.variation24h;
  const dollarRows = DOLLAR_NAMES.flatMap(([type, label]): ReportRow[] => {
    const q = quote(type);
    return q
      ? [
          {
            label,
            note: q.isImplied ? 'Calculado con el AL30' : undefined,
            cells: [q.isImplied ? '' : pesos(q.buyPrice), pesos(q.sellPrice)],
            change: quoteChange(q),
            topic: 'dolar_brecha',
          },
        ]
      : [];
  });

  const bondRows = ['AL30D', 'GD30D', 'AL35D', 'GD35D', 'AE38D', 'AL41D'].flatMap((ticker): ReportRow[] => {
    const b = find(ticker);
    return b && b.price !== null && b.tirPercent !== undefined
      ? [{ label: b.ticker, note: b.name, cells: [dollars(b.price), percent(b.tirPercent)], change: assetChange(b), topic: 'bonos_lecaps' }]
      : [];
  });

  const letras = markets.assets.filter((a) => a.tem !== undefined && a.price !== null && a.maturityDate);
  const letraPicks = [...new Set([0, Math.floor((letras.length - 1) / 2), letras.length - 1])].flatMap((i) => letras[i] ?? []);
  const letraRows = letraPicks.map(
    (l): ReportRow => ({
      label: l.ticker,
      note: `Vence el ${l.maturityDate}`,
      cells: [pesos(l.price ?? 0), percent(l.tem ?? 0)],
      change: assetChange(l),
      topic: 'bonos_lecaps',
    })
  );

  const merval = index(MERVAL);
  const mervalUsd = index(MERVAL_USD);
  const ranked = markets.assets
    .filter((a) => a.category === 'panel-lider')
    .flatMap((a) => {
      const change = assetChange(a);
      return a.price !== null && change !== null ? [{ name: a.name, ticker: a.ticker, price: a.price, change }] : [];
    })
    .sort((a, b) => b.change - a.change);
  const best = ranked.slice(0, 3).filter((a) => a.change > 0);
  const worst = ranked.slice(-3).filter((a) => a.change < 0);
  const mervalChange = merval ? indexChange(merval) : null;
  const stockRows: ReportRow[] = [
    ...(merval?.value ? [{ label: MERVAL, note: 'En puntos', cells: [formatNumber(merval.value)], change: mervalChange, topic: 'acciones_merval' as const }] : []),
    ...(mervalUsd?.value ? [{ label: 'MSCI Merval en dólares', cells: [dollars(mervalUsd.value)], change: indexChange(mervalUsd), topic: 'acciones_merval' as const }] : []),
    ...[...best, ...worst].map((a) => ({ label: a.ticker, note: a.name, cells: [pesos(a.price)], change: a.change, topic: 'acciones_merval' as const })),
  ];
  const energyRows = present(
    ENERGY_TICKERS.map((ticker) => {
      const a = find(ticker);
      return a ? priceRow(a, assetChange(a), 'rigi_energia') : null;
    })
  );

  const official = (topic: TopicId, label: string, point: SeriesPoint | null | undefined, format: (v: number) => string): ReportRow | null =>
    point
      ? { topic, label, cells: [format(point.value), point.previous === null ? '' : format(point.previous), shortDay(point.date)] }
      : null;
  const macroRows = present([
    official('balance_bcra', 'Reservas del BCRA, en millones', reserves, (v) => dollars(v, 0)),
    official('balance_bcra', 'Base monetaria, en billones', macro.monetaryBase, (v) => pesos(v / 1_000_000, 1)),
    official('fmi_deuda_externa', 'Riesgo país, en puntos', countryRisk, (v) => formatNumber(v, 0)),
    official('macro_inflacion', 'Inflación mensual', macro.monthlyInflation, (v) => percent(v, 1)),
    official('macro_inflacion', 'Inflación en 12 meses', macro.yearlyInflation, (v) => percent(v, 1)),
    official('macro_inflacion', 'Plazo fijo a 30 días, tasa anual', macro.rates.deposits30, percent),
    official('macro_inflacion', 'Tasa TAMAR, anual', macro.rates.tamar, percent),
  ]);

  const worldRows = [
    ...['S&P 500', 'Nasdaq 100'].flatMap((name): ReportRow[] => {
      const i = index(name);
      return i?.value ? [{ label: name, cells: [formatNumber(i.value)], change: indexChange(i), topic: 'wall_street_global' }] : [];
    }),
    ...present(
      WORLD_TICKERS.map(([ticker, topic]) => {
        const a = find(ticker);
        return a ? priceRow(a, assetChange(a), topic) : null;
      })
    ),
  ];

  const sections = [
    { title: 'Dólar', columns: ['Compra', 'Venta'], changeTitle: words.column, rows: dollarRows, source: 'DolarApi y ArgentinaDatos' },
    { title: 'Bonos en dólares', columns: ['Precio', 'TIR anual'], changeTitle: words.column, rows: bondRows, source: 'data912. La TIR es cálculo propio' },
    { title: 'Lecaps y Boncaps', columns: ['Precio', 'Tasa mensual'], changeTitle: words.column, rows: letraRows, source: 'ArgentinaDatos' },
    { title: 'Acciones', columns: ['Último'], changeTitle: words.column, rows: stockRows, source: 'data912 y Yahoo Finance' },
    { title: 'Energía y minería', columns: ['Último'], changeTitle: words.column, rows: energyRows, source: 'data912 y Yahoo Finance' },
    { title: 'Reservas, tasas e inflación', columns: ['Último', words.previous, 'Fecha'], rows: macroRows, source: 'BCRA y ArgentinaDatos' },
    { title: 'Mundo', columns: ['Último'], changeTitle: words.column, rows: worldRows, source: 'Yahoo Finance' },
  ].filter((s) => s.rows.length > 0);

  const wholesale = quote('mayorista');
  const ccl = quote('ccl');
  const mep = quote('mep');
  const al30 = find('AL30D');
  const mepChange = mep && base ? quoteChange(mep) : null;
  const lowest = worst.at(-1);
  const movers = present([
    best[0] ? `la que más subió fue ${best[0].name} (${percent(best[0].change)})` : null,
    lowest ? `la que más bajó fue ${lowest.name} (${percent(Math.abs(lowest.change))})` : null,
  ]);
  const summary = present<Tagged>([
    wholesale && ccl
      ? {
          topic: 'dolar_brecha',
          text: `El mayorista quedó en ${pesos(wholesale.sellPrice)} y el contado con liquidación en ${pesos(ccl.sellPrice)}: la brecha es de ${percent((ccl.sellPrice / wholesale.sellPrice - 1) * 100, 1)}.`,
        }
      : null,
    mepChange !== null ? { topic: 'dolar_brecha', text: `El dólar MEP ${moved(mepChange)} ${words.during}.` } : null,
    mervalChange !== null
      ? { topic: 'acciones_merval', text: `El Merval ${moved(mervalChange)}${base ? ` ${words.during}` : ''}.` }
      : null,
    movers.length > 0
      ? { topic: 'acciones_merval', text: `En el panel líder${base ? `, ${words.during}` : ''}, ${movers.join(' y ')}.` }
      : null,
    al30?.tirPercent !== undefined
      ? { topic: 'bonos_lecaps', text: `El AL30 rinde ${percent(al30.tirPercent, 1)} anual en dólares.` }
      : null,
    countryRisk
      ? {
          topic: 'fmi_deuda_externa',
          text: `El riesgo país está en ${formatNumber(countryRisk.value, 0)} puntos${
            countryRisk.previous !== null && countryRisk.previous !== countryRisk.value
              ? `, ${formatNumber(Math.abs(countryRisk.value - countryRisk.previous), 0)} ${countryRisk.value > countryRisk.previous ? 'más' : 'menos'} que ${words.reference}`
              : ''
          }.`,
        }
      : null,
    reserves
      ? {
          topic: 'balance_bcra',
          text: `Las reservas del Banco Central eran de ${dollars(reserves.value, 0)} millones al ${shortDay(reserves.date)}${
            reserves.previous !== null && reserves.previous !== reserves.value
              ? `, ${dollars(Math.abs(reserves.value - reserves.previous), 0)} millones ${reserves.value > reserves.previous ? 'más' : 'menos'} que ${words.reference}`
              : ''
          }.`,
        }
      : null,
  ]);

  const nextPayment = buildSchedule(2030).find((p) => p.date > day);
  const nextLetra = letras.map((l) => ({ day: isoDay(l.maturityDate ?? ''), ticker: l.ticker })).find((l) => l.day > day);
  const agenda = present<ClosingReport['agenda'][number]>([
    nextLetra ? { day: nextLetra.day, event: `Vence la ${nextLetra.ticker}`, topic: 'bonos_lecaps' } : null,
    nextPayment ? { day: nextPayment.date, event: 'Pagan intereses y capital el AL30 y el GD30', topic: 'fmi_deuda_externa' } : null,
    macro.nextInflationDate && macro.nextInflationDate > day ? { day: macro.nextInflationDate, event: 'El INDEC publica la inflación', topic: 'macro_inflacion' } : null,
  ]).sort((a, b) => a.day.localeCompare(b.day));

  const headline = present<Tagged>([
    mep ? { topic: 'dolar_brecha', text: `dólar MEP a ${pesos(mep.sellPrice, 0)}` } : null,
    countryRisk ? { topic: 'fmi_deuda_externa', text: `riesgo país en ${formatNumber(countryRisk.value, 0)}` } : null,
  ]);

  return {
    day,
    title: words.title,
    subjectBase: words.subject(day),
    headline,
    summary,
    sections,
    agenda,
    marketOpened: markets.lastSession === null ? null : markets.lastSession === day,
    lastSession: markets.lastSession,
  };
};

/** Deja solo los temas elegidos. Sin una elección válida, el informe va completo. */
export const forTopics = (report: ClosingReport, topics: readonly string[]): ClosingReport => {
  const wanted = <T extends { readonly topic: TopicId }>(items: readonly T[]) => items.filter((i) => topics.includes(i.topic));
  const sections = report.sections.map((s) => ({ ...s, rows: wanted(s.rows) })).filter((s) => s.rows.length > 0);
  if (sections.length === 0) return report;
  return { ...report, sections, summary: wanted(report.summary), headline: wanted(report.headline), agenda: wanted(report.agenda) };
};

export const subjectOf = (report: ClosingReport): string => {
  const headline = report.headline.map((h) => h.text).join(' y ');
  return headline ? `${report.subjectBase}: ${headline}` : report.subjectBase;
};

/** `null` si no alcanza la información para un informe útil. */
export const loadClosingReport = async (
  edition: Edition = buildEdition('daily', localDay(new Date()))
): Promise<ClosingReport | null> => {
  const [dollarQuotes, markets, macro, base] = await Promise.all([
    DolarService.getQuotes().catch((error: unknown) => {
      console.warn('[closingReport] dólar:', error instanceof Error ? error.message : error);
      return [];
    }),
    MarketsService.getMarketOverview(),
    MacroService.getOverview(),
    edition.since ? loadPeriodBase(edition.since, [...ENERGY_TICKERS, ...WORLD_TICKERS.map(([t]) => t)]) : null,
  ]);
  const report = buildClosingReport({ edition, base, dollars: dollarQuotes, markets, macro });
  const titles = report.sections.map((s) => s.title);
  return titles.includes('Dólar') && (titles.includes('Bonos en dólares') || titles.includes('Acciones')) ? report : null;
};
