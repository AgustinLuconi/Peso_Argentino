import { describe, expect, it } from 'vitest';
import { buildSchedule, computeBondMetrics, SOVEREIGN_BONDS } from '../bondMath';

describe('Bonos del canje 2020', () => {
  it('devuelve todo el capital en cada bono', () => {
    for (const { year } of SOVEREIGN_BONDS) {
      const schedule = buildSchedule(year);
      expect(schedule.reduce((sum, p) => sum + p.amortization, 0)).toBeCloseTo(100, 6);
      expect(schedule[schedule.length - 1].residualAfter).toBe(0);
    }
  });

  it('respeta la cantidad de cuotas del decreto', () => {
    const installments = (year: 2029 | 2030 | 2035 | 2038 | 2041 | 2046) =>
      buildSchedule(year).filter((p) => p.amortization > 0).length;
    expect([2029, 2030, 2035, 2038, 2041, 2046].map((y) => installments(y as 2029))).toEqual([10, 13, 10, 22, 28, 44]);
  });

  it('calcula el pago del AL30 de enero de 2027: 8 de capital más 0,75% anual sobre 64', () => {
    const payment = buildSchedule(2030).find((p) => p.date === '2027-01-09');
    expect(payment?.amortization).toBe(8);
    expect(payment?.interest).toBeCloseTo(0.24, 6);
    expect(payment?.residualAfter).toBe(56);
  });

  it('sube el cupón del AL30 a 1,75% después de julio de 2027', () => {
    const rate = (date: string) => buildSchedule(2030).find((p) => p.date === date)?.annualRate;
    expect(rate('2027-07-09')).toBe(0.75);
    expect(rate('2028-01-09')).toBe(1.75);
  });

  it('la TIR descuenta los pagos exactamente al precio', () => {
    const today = '2026-12-25';
    const metrics = computeBondMetrics(2030, 53.19, today);
    if (!metrics) throw new Error('sin métricas');
    const value = buildSchedule(2030)
      .filter((p) => p.date > today)
      .reduce((sum, p) => {
        const years = (Date.parse(p.date) - Date.parse(today)) / 86_400_000 / 365;
        return sum + (p.interest + p.amortization) / Math.pow(1 + metrics.tir / 100, years);
      }, 0);
    expect(value).toBeCloseTo(53.19, 6);
    expect(metrics.residual).toBe(64);
    expect(metrics.parity).toBeCloseTo((53.19 / metrics.technicalValue) * 100, 6);
  });

  it('a valor técnico, la TIR queda cerca del cupón', () => {
    const metrics = computeBondMetrics(2029, 100, '2024-07-09');
    expect(metrics?.tir).toBeCloseTo(1, 1);
  });
});
