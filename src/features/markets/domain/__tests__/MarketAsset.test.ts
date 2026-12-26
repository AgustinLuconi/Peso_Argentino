import { describe, expect, it } from 'vitest';
import { daysUntil, MarketAsset, returnToMaturity, selectLetras } from '../MarketAsset';

const NOW = new Date(2026, 11, 25, 15);
const base: MarketAsset = {
  ticker: 'S29E7', name: 'Lecap enero 2027', category: 'bonos-pesos', currency: 'ARS', price: 109.33,
  variation24h: 0, variationMonth: null, variationYear: null, high52w: null, low52w: null, rsi14: null,
  source: 'ArgentinaDatos', asOf: null, maturityDate: '29/01/2027', tna: 24.57, tem: 2.05, tea: 27.52,
};

describe('Letras a tasa fija', () => {
  it('cuenta los días hasta el vencimiento', () => {
    expect(daysUntil('29/01/2027', NOW)).toBe(35);
  });

  it('deja afuera las vencidas, las que no tienen precio y los bonos sin TEM', () => {
    const letras = selectLetras(
      [base, { ...base, maturityDate: '31/01/2025' }, { ...base, price: null }, { ...base, tem: undefined }],
      NOW
    );
    expect(letras).toHaveLength(1);
  });

  it('un año entero rinde la TEA', () => {
    expect(returnToMaturity({ tea: 30, daysToMaturity: 365 })).toBeCloseTo(30, 6);
  });
});
