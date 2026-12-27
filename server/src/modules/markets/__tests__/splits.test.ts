import { expect, it } from 'vitest';
import { adjustSplits } from '../splits';

const row = (date: string, close: number) => ({ date, close, high: close, low: close });

it('lleva los precios anteriores al split a la escala actual', () => {
  const rows = [row('2026-07-31', 72_000), row('2026-08-03', 7_100), row('2026-08-04', 7_000)];
  expect(adjustSplits('stocks/YPFD', rows).map((r) => r.close)).toEqual([7_200, 7_100, 7_000]);
});

it('no ajusta dos veces ni toca otros activos', () => {
  const adjusted = [row('2026-07-31', 7_200), row('2026-08-03', 7_100)];
  expect(adjustSplits('stocks/YPFD', adjusted)).toBe(adjusted);
  const other = [row('2026-07-31', 72_000), row('2026-08-03', 7_100)];
  expect(adjustSplits('stocks/GGAL', other)).toBe(other);
});
