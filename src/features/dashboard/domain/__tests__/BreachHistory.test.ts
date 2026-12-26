import { describe, expect, it } from 'vitest';
import { breachPercent, selectPeriod } from '../BreachHistory';

const NOW = new Date('2026-12-24T12:00:00Z');
const history = Array.from({ length: 200 }, (_, i) => ({
  date: new Date(NOW.getTime() - (199 - i) * 86_400_000).toISOString().slice(0, 10),
  official: 1000,
  ccl: 1000 + i,
}));

describe('Historial de la brecha', () => {
  it('calcula la brecha', () => {
    expect(breachPercent({ official: 1629, ccl: 1751.3 })).toBeCloseTo(7.51, 2);
  });

  it('recorta al período y conserva los extremos', () => {
    expect(selectPeriod(history, '1M', 60, NOW).length).toBeLessThanOrEqual(31);
    const all = selectPeriod(history, 'ALL', 60, NOW);
    expect(all).toHaveLength(60);
    expect(all[0]).toBe(history[0]);
    expect(all[59]).toBe(history[199]);
  });

  it('reparte los puntos por fecha aunque lo viejo sea semanal', () => {
    const day = (n: number) => new Date(NOW.getTime() - n * 86_400_000).toISOString().slice(0, 10);
    const weekly = Array.from({ length: 52 }, (_, i) => ({ date: day(728 - i * 7), official: 1, ccl: 1 }));
    const daily = Array.from({ length: 365 }, (_, i) => ({ date: day(364 - i), official: 1, ccl: 1 }));
    const picked = selectPeriod([...weekly, ...daily], '3Y', 25, NOW);
    const old = picked.filter((p) => p.date < day(364)).length;
    expect(old).toBeGreaterThanOrEqual(11);
    expect(old).toBeLessThanOrEqual(14);
  });
});
