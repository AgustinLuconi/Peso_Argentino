import { ClosingReport, formatNumber, loadClosingReport, ReportRow, ReportSection } from '../newsletter/closingReport';
import { getTradeSummary, TradePeriod, TradeSummary } from '../macro/tradeBalance';
import { RatesService } from '../rates/RatesService';
import type { SavingsKind, SavingsOption } from '../rates/savingsOptions';

export interface MarketContext {
  /** Momento en que se armó, ISO 8601. */
  readonly asOf: string;
  readonly report: ClosingReport | null;
  readonly savings: readonly SavingsOption[];
  readonly trade: TradeSummary | null;
}

const KINDS: readonly (readonly [SavingsKind, string])[] = [
  ['account', 'Cuentas remuneradas'],
  ['fund', 'Fondos de billeteras'],
  ['term', 'Plazos fijos a 30 días'],
];
const BEST_PER_KIND = 4;

/** Una fila como texto: "MEP: Venta $ 1.664,79. Variación del día: 0,26%". */
export const describeRow = (section: ReportSection, row: ReportRow): string => {
  const cells = section.columns.flatMap((column, i) => (row.cells[i] ? [`${column} ${row.cells[i]}`] : []));
  const change = row.change == null ? '' : `. Variación del día: ${formatNumber(row.change)}%`;
  return `${row.label}${row.note ? ` (${row.note})` : ''}: ${cells.join(', ')}${change}`;
};

export const describeSaving = (o: SavingsOption): string => {
  const limits = [
    o.minimum ? `desde $ ${formatNumber(o.minimum, 0)}` : '',
    o.limit ? `hasta $ ${formatNumber(o.limit, 0)}` : '',
    o.note ?? '',
  ].filter(Boolean);
  return `${o.name}: ${formatNumber(o.tna)}% de TNA${limits.length > 0 ? ` (${limits.join(', ')})` : ''}`;
};

export const bestSavings = (options: readonly SavingsOption[]): { readonly title: string; readonly options: readonly SavingsOption[] }[] =>
  KINDS.flatMap(([kind, title]) => {
    const best = options
      .filter((o) => o.kind === kind)
      .sort((a, b) => b.tna - a.tna)
      .slice(0, BEST_PER_KIND);
    return best.length > 0 ? [{ title, options: best }] : [];
  });

const localTime = (iso: string) =>
  new Date(iso).toLocaleString('es-AR', { timeZone: 'America/Argentina/Buenos_Aires', dateStyle: 'full', timeStyle: 'short' });

const describeTrade = (p: TradePeriod): string =>
  `exportaciones US$ ${formatNumber(p.exports.value, 0)} millones, importaciones US$ ${formatNumber(p.imports.value, 0)} millones, saldo US$ ${formatNumber(p.balance, 0)} millones`;

/** Los datos del momento como texto para el modelo. Lo que no respondió no figura. */
export const describeContext = ({ asOf, report, savings, trade }: MarketContext): string => {
  const lines = [`Fecha y hora de consulta: ${localTime(asOf)} (Argentina).`];
  if (report?.marketOpened === false) {
    lines.push(`Hoy no hubo rueda. Los precios de acciones, bonos, MEP y contado con liquidación son del ${report.lastSession}, la última rueda.`);
  }
  for (const section of report?.sections ?? []) {
    lines.push('', `${section.title} (fuente: ${section.source})`, ...section.rows.map((r) => `- ${describeRow(section, r)}`));
  }
  if (report && report.agenda.length > 0) {
    lines.push('', 'Próximas fechas', ...report.agenda.map((a) => `- ${a.day}: ${a.event}`));
  }
  for (const group of bestSavings(savings)) {
    lines.push('', `${group.title} con mejor tasa (fuente: ArgentinaDatos)`, ...group.options.map((o) => `- ${describeSaving(o)}`));
  }
  if (trade) {
    lines.push('', 'Balanza comercial (fuente: INDEC)', `- Mes ${trade.period}: ${describeTrade(trade.month)}`);
    if (trade.yearToDate) lines.push(`- Acumulado de enero a ${trade.period}: ${describeTrade(trade.yearToDate)}`);
  }
  if (lines.length === 1) lines.push('', 'Las fuentes no respondieron: no hay ningún valor disponible.');
  return lines.join('\n');
};

/** Nunca falla: si una fuente no responde, esa parte queda vacía. */
export const loadMarketContext = async (): Promise<MarketContext> => {
  const [report, savings, trade] = await Promise.all([
    loadClosingReport().catch(() => null),
    RatesService.getComparison().catch(() => null),
    getTradeSummary(),
  ]);
  return { asOf: new Date().toISOString(), report, savings: savings?.options ?? [], trade };
};
