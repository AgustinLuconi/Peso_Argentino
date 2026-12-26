import { describe, expect, it } from 'vitest';
import { simulateCarry } from '../carryTrade';
import { rankSavings, SavingsOption } from '../savings';

const option = (over: Partial<SavingsOption>): SavingsOption => ({
  id: 'a', name: 'A', kind: 'account', tna: 20, minimum: null, limit: null, note: null, date: null, ...over,
});

describe('Comparador de ahorro', () => {
  it('no paga intereses sobre lo que supera el tope', () => {
    const [first, second] = rankSavings(
      [option({ id: 'alta', tna: 25, limit: 750_000 }), option({ id: 'sin-tope', tna: 19 })],
      5_000_000
    );
    expect(first.id).toBe('sin-tope');
    expect(second.isCapped).toBe(true);
    expect(second.gain).toBeCloseTo((750_000 * 25 * 30) / 36_500, 6);
  });

  it('muestra solo el tramo que corresponde al monto', () => {
    const tiers = [option({ id: 'bajo', minimum: 1, limit: 750_000 }), option({ id: 'medio', minimum: 750_001, limit: 2_250_000 })];
    expect(rankSavings(tiers, 500_000).map((o) => o.id)).toEqual(['bajo']);
    expect(rankSavings(tiers, 1_000_000).map((o) => o.id)).toEqual(['medio']);
  });
});

describe('Simulador de carry trade', () => {
  const base = {
    amount: 1_000_000, days: 365, lecapTea: 30, termTna: 22.44, monthlyInflation: 1.5, entryDollar: 1600, exitDollar: 1600,
  };

  it('en un año la Lecap rinde su TEA', () => {
    expect(simulateCarry(base).lecapFinal).toBeCloseTo(1_300_000, 4);
  });

  it('el plazo fijo a 30 días paga la tasa nominal', () => {
    expect(simulateCarry({ ...base, days: 30 }).termYield).toBeCloseTo((22.44 * 30) / 365, 6);
  });

  it('con el dólar de equilibrio no gana ni pierde', () => {
    const { breakEvenDollar } = simulateCarry(base);
    expect(breakEvenDollar).toBeCloseTo(2080, 6);
    expect(simulateCarry({ ...base, exitDollar: breakEvenDollar }).dollarYield).toBeCloseTo(0, 6);
    expect(simulateCarry({ ...base, exitDollar: 2500 }).dollarYield).toBeLessThan(0);
  });
});
