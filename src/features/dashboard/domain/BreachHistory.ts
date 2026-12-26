/** Oficial y contado con liquidación de un mismo día. */
export interface BreachPoint {
  /** AAAA-MM-DD */
  readonly date: string;
  readonly official: number;
  readonly ccl: number;
}

export type BreachTimeframe = '1M' | '3M' | '6M' | '1Y' | '3Y' | 'ALL';

const DAYS: Readonly<Record<BreachTimeframe, number>> = {
  '1M': 31,
  '3M': 92,
  '6M': 183,
  '1Y': 366,
  '3Y': 1097,
  ALL: Infinity,
};

export const breachPercent = (p: Pick<BreachPoint, 'official' | 'ccl'>): number => (p.ccl / p.official - 1) * 100;

/** Recorta al período y deja hasta `max` puntos a distancias iguales en el tiempo, con el primero y el último. */
export const selectPeriod = (
  history: readonly BreachPoint[],
  timeframe: BreachTimeframe,
  max: number = 60,
  now: Date = new Date()
): BreachPoint[] => {
  const from = now.getTime() - DAYS[timeframe] * 86_400_000;
  const rows = history.filter((p) => Date.parse(p.date) >= from);
  if (rows.length <= max) return rows;
  // Los datos viejos son semanales y los nuevos, diarios: repartir por cantidad deformaría el eje
  const start = Date.parse(rows[0].date);
  const step = (Date.parse(rows[rows.length - 1].date) - start) / (max - 1);
  const picked: BreachPoint[] = [];
  let index = 0;
  for (let i = 0; i < max; i++) {
    const target = start + i * step;
    while (index < rows.length - 1 && Date.parse(rows[index].date) < target) index++;
    if (picked[picked.length - 1] !== rows[index]) picked.push(rows[index]);
  }
  return picked;
};
