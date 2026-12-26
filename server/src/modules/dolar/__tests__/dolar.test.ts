import { describe, expect, it } from 'vitest';
import { buildQuotes } from '../DolarService';
import { changeFrom, DollarHouse, DollarRow, joinBreach, parseDollarRows } from '../dollarHistory';

const NOW = new Date('2026-12-24T23:30:00Z');
const AT = '2026-12-24T23:25:00.000Z';
const bonds = new Map([
  ['AL30', { price: 88550, change: 1 }],
  ['AL30D', { price: 53.19, change: 0 }],
]);
const history = (rows: Partial<Record<DollarHouse, DollarRow[]>>) => new Map(Object.entries(rows) as [DollarHouse, DollarRow[]][]);

describe('Variación del dólar', () => {
  it('compara con el último día anterior, aunque haya un feriado en el medio', () => {
    const rows = [
      { date: '2026-12-22', sell: 1700 },
      { date: '2026-12-24', sell: 1705 },
    ];
    expect(changeFrom(rows, 1717, '2026-12-24')).toBeCloseTo(1, 6);
  });

  it('no inventa una variación si falta el historial o es viejo', () => {
    expect(changeFrom(null, 1705, '2026-12-24')).toBeNull();
    expect(changeFrom([{ date: '2026-11-01', sell: 1600 }], 1705, '2026-12-24')).toBeNull();
  });
});

describe('Cotizaciones', () => {
  const items = [
    { casa: 'oficial', compra: 1605, venta: 1655, fechaActualizacion: AT },
    { casa: 'blue', compra: 1685, venta: 1705, fechaActualizacion: AT },
    { casa: 'bolsa', compra: 1597, venta: 1928.8, fechaActualizacion: AT },
  ];

  it('calcula variación y brecha con datos reales', () => {
    const quotes = buildQuotes(items, history({ blue: [{ date: '2026-12-23', sell: 1712 }] }), bonds, NOW);
    const blue = quotes.find((q) => q.type === 'blue');
    expect(blue?.variation24h).toBe(-0.41);
    expect(blue?.breachPercent).toBe(3.02);
    expect(blue?.sparkline).toEqual([1712, 1705]);
    expect(quotes.find((q) => q.type === 'oficial')?.variation24h).toBeNull();
  });

  it('reemplaza un MEP absurdo por el del AL30, o lo omite', () => {
    const mep = buildQuotes(items, history({}), bonds, NOW).find((q) => q.type === 'mep');
    expect(mep).toMatchObject({ sellPrice: 1664.79, buyPrice: 1664.79, variation24h: 1, isImplied: true });
    expect(buildQuotes(items, history({}), new Map(), NOW).some((q) => q.type === 'mep')).toBe(false);
  });
});

describe('Historial de la brecha', () => {
  it('descarta los días de bolsa con puntas absurdas', () => {
    const raw = [
      { fecha: '2026-12-23', compra: 1740, venta: 1750 },
      { fecha: '2026-12-24', compra: 1500, venta: 1900 },
    ];
    expect(parseDollarRows(raw, 'contadoconliqui')).toEqual([{ date: '2026-12-23', sell: 1750 }]);
    expect(parseDollarRows(raw, 'tarjeta')).toHaveLength(2);
  });

  it('une por fecha y deja un dato por semana en lo más viejo', () => {
    const days = Array.from({ length: 14 }, (_, i) => `2020-01-${String(i + 1).padStart(2, '0')}`);
    const rows = [...days, '2026-12-22', '2026-12-23'].map((date) => ({ date, sell: 100 }));
    const joined = joinBreach(rows, rows.slice(0, -1), NOW);
    expect(joined.map((r) => r.date)).toEqual(['2020-01-01', '2020-01-08', '2026-12-22']);
  });
});
