import { describe, expect, it } from 'vitest';
import { calculateRsi14, computeHistoryMetrics } from '../historyMetrics';
import { HistoryRow, parseLetras, parsePanel } from '../marketSources';

const NOW = new Date('2026-12-25T15:00:00Z');
const row = (daysAgo: number, close: number): HistoryRow => ({
  date: new Date(NOW.getTime() - daysAgo * 86_400_000).toISOString().slice(0, 10),
  close,
  high: close,
  low: close,
});
const series = (days: number, closeAt: (daysAgo: number) => number) =>
  Array.from({ length: days }, (_, i) => row(days - i, closeAt(days - i)));

describe('Historial', () => {
  it('compara contra el cierre real de hace 30 y 365 días', () => {
    const rows = series(390, (d) => (d >= 365 ? 50 : d >= 30 ? 80 : 100));
    const m = computeHistoryMetrics(rows, 100, NOW);
    expect(m.variationMonth).toBe(25);
    expect(m.variationYear).toBe(100);
    expect(m.high52w).toBe(100);
  });

  it('no inventa la variación anual si faltan datos', () => {
    const m = computeHistoryMetrics(series(60, () => 100), 110, NOW);
    expect(m.variationMonth).toBe(10);
    expect(m.variationYear).toBeNull();
    expect(m.high52w).toBeNull();
  });

  it('ignora lo anterior a un split sin ajustar', () => {
    const m = computeHistoryMetrics(series(390, (d) => (d > 100 ? 1000 : 100)), 100, NOW);
    expect(m.variationMonth).toBe(0);
    expect(m.variationYear).toBeNull();
  });

  it('descarta un historial viejo o en otra escala', () => {
    expect(computeHistoryMetrics(series(390, () => 100), 5000, NOW).variationMonth).toBeNull();
    expect(computeHistoryMetrics([row(90, 100), row(60, 100)], 100, NOW).variationMonth).toBeNull();
  });

  it('calcula el RSI solo con 15 cierres o más', () => {
    expect(calculateRsi14([1, 2, 3])).toBeNull();
    expect(calculateRsi14(Array.from({ length: 20 }, (_, i) => i + 1))).toBe(100);
    expect(calculateRsi14(Array.from({ length: 41 }, (_, i) => (i % 2 ? 101 : 100)))).toBeCloseTo(50, -1);
  });
});

describe('Lectura de las fuentes', () => {
  it('descarta precios en cero de data912', () => {
    const panel = parsePanel([
      { symbol: 'GGAL', c: 5605, pct_change: -0.53 },
      { symbol: 'XXXX', c: 0, pct_change: 0 },
      { symbol: 'YYYY', c: null },
    ]);
    expect(panel.get('GGAL')).toEqual({ price: 5605, change: -0.53 });
    expect(panel.size).toBe(1);
  });

  it('toma Lecaps y Boncaps, y deja afuera el resto', () => {
    const item = {
      precioArs: 109.33, tnaPorcentaje: 24.57, teaPorcentaje: 27.52, temPorcentaje: 2.05,
      variacionPorcentaje: -0.01, fechaVencimiento: '2027-01-29',
    };
    const letras = parseLetras({
      fechaActualizacion: '2026-12-25T02:37:00.000Z',
      letras: [{ ...item, ticker: 'S29E7' }, { ...item, ticker: 'T30J7' }, { ...item, ticker: 'TY30P' }, { ...item, ticker: 'S16F7', precioArs: 0 }],
    });
    expect(letras?.data.map((l) => l.ticker)).toEqual(['S29E7', 'T30J7']);
    expect(letras?.asOf).toBe('2026-12-25T02:37:00.000Z');
  });
});
