import { describe, expect, it } from 'vitest';
import { parseTrade, summarizeTrade } from '../tradeBalance';

const month = (period: string, exports: number, imports: number) => ({ period, exports, imports, balance: exports - imports });

describe('Balanza comercial', () => {
  it('lee las series oficiales y las ordena', () => {
    const data = [
      ['2026-09-01', 10035.98, 7059.5, 2976.48],
      ['2026-08-01', 8865.88, 6706.59, 2159.29],
    ];
    expect(parseTrade({ data })).toEqual([
      { period: '2026-08', exports: 8865.88, imports: 6706.59, balance: 2159.29 },
      { period: '2026-09', exports: 10035.98, imports: 7059.5, balance: 2976.48 },
    ]);
  });

  it('descarta meses incompletos o con las columnas cambiadas', () => {
    expect(parseTrade({ data: [['2026-09-01', 100, null, 50], ['2026-08-01', 60, 100, 40], ['x', 3, 2, 1], null] })).toEqual([]);
    expect(parseTrade({ error: 'x' })).toEqual([]);
  });

  it('compara el mes y el acumulado con un año antes', () => {
    const s = summarizeTrade([month('2025-01', 100, 50), month('2025-02', 100, 50), month('2026-01', 110, 60), month('2026-02', 130, 40)]);
    expect(s?.period).toBe('2026-02');
    expect(s?.month.balance).toBe(90);
    expect(s?.month.exports.yearChange).toBeCloseTo(30);
    expect(s?.yearToDate?.balance).toBe(140);
    expect(s?.yearToDate?.imports.yearChange).toBeCloseTo(0);
  });

  it('no completa lo que falta', () => {
    const s = summarizeTrade([month('2026-01', 110, 60), month('2026-03', 130, 40)]);
    expect(s?.yearToDate).toBeNull();
    expect(s?.month.exports.yearChange).toBeNull();
    expect(summarizeTrade([])).toBeNull();
  });
});
