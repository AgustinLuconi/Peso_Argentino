import type { PricePoint } from '../application/MarketRepositoryPort';

export const PRICE_RANGES = [
  { id: '1M', label: '1 mes', days: 30 },
  { id: '3M', label: '3 meses', days: 91 },
  { id: '6M', label: '6 meses', days: 182 },
  { id: '1Y', label: '1 año', days: 365 },
] as const;

export type PriceRangeId = (typeof PRICE_RANGES)[number]['id'];

const DAY_MS = 86_400_000;
/** Feriados y fines de semana: el primer cierre puede caer unos días después del inicio. */
const SLACK_DAYS = 10;
const time = (date: string) => Date.parse(`${date}T00:00:00Z`);

/** Los períodos se cuentan desde el último cierre, no desde hoy. */
export const pointsInRange = (history: readonly PricePoint[], range: PriceRangeId): readonly PricePoint[] => {
  const last = history.at(-1);
  if (!last) return [];
  const days = PRICE_RANGES.find((r) => r.id === range)?.days ?? 365;
  return history.filter((p) => time(p.date) >= time(last.date) - days * DAY_MS);
};

/** Solo los períodos que el historial cubre: no se ofrece "1 año" con tres meses de datos. */
export const coveredRanges = (history: readonly PricePoint[]) => {
  const first = history[0];
  const last = history.at(-1);
  if (!first || !last) return [];
  const span = (time(last.date) - time(first.date)) / DAY_MS;
  return PRICE_RANGES.filter((r) => span >= r.days - SLACK_DAYS);
};
