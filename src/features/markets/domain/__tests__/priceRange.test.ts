import { describe, expect, it } from 'vitest';
import { coveredRanges, pointsInRange } from '../priceRange';

const history = (days: number) =>
  Array.from({ length: days }, (_, i) => ({
    date: new Date(Date.UTC(2026, 11, 23) - (days - 1 - i) * 86_400_000).toISOString().slice(0, 10),
    close: 100 + i,
    closeUsd: null,
  }));

describe('Períodos del gráfico', () => {
  it('cuenta desde el último cierre', () => {
    const points = pointsInRange(history(100), '1M');
    expect([points[0].date, points.at(-1)?.date]).toEqual(['2026-11-23', '2026-12-23']);
  });

  it('ofrece solo los períodos que el historial cubre', () => {
    expect(coveredRanges(history(100)).map((r) => r.id)).toEqual(['1M', '3M']);
    expect(coveredRanges(history(366)).map((r) => r.id)).toEqual(['1M', '3M', '6M', '1Y']);
    expect(coveredRanges(history(5))).toEqual([]);
    expect(coveredRanges([])).toEqual([]);
  });
});
