import { describe, expect, it } from 'vitest';
import { buildPriceHistory } from '../priceHistory';

const now = new Date('2026-12-27T18:00:00Z');
const row = (date: string, close: number) => ({ date, close, high: close, low: close });

describe('Historial para el gráfico', () => {
  it('pasa cada cierre a dólares con el contado con liqui de ese día o el anterior cercano', () => {
    const ccl = [
      { date: '2026-12-18', sell: 1700 },
      { date: '2026-12-22', sell: 1750 },
    ];
    const rows = [row('2026-12-10', 3400), row('2026-12-21', 3400), row('2026-12-22', 3500), row('2026-12-23', 3500)];
    expect(buildPriceHistory(rows, 3500, ccl, now)).toEqual([
      { date: '2026-12-10', close: 3400, closeUsd: null },
      { date: '2026-12-21', close: 3400, closeUsd: 2 },
      { date: '2026-12-22', close: 3500, closeUsd: 2 },
      { date: '2026-12-23', close: 3500, closeUsd: 2 },
    ]);
  });

  it('no dibuja lo anterior a un split ni un historial viejo o de otra escala', () => {
    const rows = [row('2026-12-21', 9000), row('2026-12-22', 900), row('2026-12-23', 910)];
    expect(buildPriceHistory(rows, 910, null, now).map((p) => p.date)).toEqual(['2026-12-22', '2026-12-23']);
    expect(buildPriceHistory([row('2026-11-01', 900)], 900, null, now)).toEqual([]);
    expect(buildPriceHistory([row('2026-12-23', 90)], 900, null, now)).toEqual([]);
  });
});
