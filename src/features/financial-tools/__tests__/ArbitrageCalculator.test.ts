import { describe, it, expect } from 'vitest';
import { ArbitrageCalculator } from '../application/ArbitrageCalculator';
import { CurrencyPricePoint } from '../domain/ArbitrageModels';

describe('ArbitrageCalculator', () => {
  const samplePrices: readonly CurrencyPricePoint[] = [
    { code: 'oficial', label: 'Oficial BNA', buyPrice: 1000, sellPrice: 1050 },
    { code: 'blue', label: 'Dólar Blue', buyPrice: 1200, sellPrice: 1220 },
    { code: 'mep', label: 'Dólar MEP', buyPrice: 1195, sellPrice: 1200 },
    { code: 'ccl', label: 'Dólar CCL', buyPrice: 1250, sellPrice: 1260 },
    { code: 'cripto', label: 'Dólar Cripto', buyPrice: 1210, sellPrice: 1215 },
  ];

  describe('calculateCrossSpreads', () => {
    it('calculates the spread between base currency and target currency accurately', () => {
      const spreads = ArbitrageCalculator.calculateCrossSpreads(samplePrices, 'oficial');
      
      const cclSpread = spreads.find((s) => s.toCode === 'ccl');
      expect(cclSpread).toBeDefined();
      // Oficial sell: 1050, CCL sell: 1260. Spread: (1260 - 1050) / 1050 = 20%
      expect(cclSpread?.spreadAmount).toBe(210);
      expect(cclSpread?.spreadPercent).toBeCloseTo(20.0, 1);
    });

    it('returns empty array if base currency is not found', () => {
      const spreads = ArbitrageCalculator.calculateCrossSpreads(samplePrices, 'mayorista');
      expect(spreads).toHaveLength(0);
    });
  });

  describe('calculateCableArbitrage (MEP ➔ CCL)', () => {
    it('calculates cable swap spread and net USD received after ALyC commissions', () => {
      const result = ArbitrageCalculator.calculateCableArbitrage({
        initialMepAmountUsd: 10000,
        mepPrice: 1200,
        cclPrice: 1260,
        alycCommissionPercent: 0.5,
        parkingDays: 1,
      });

      // Gross cable spread: (1260 - 1200) / 1200 = 5.0%
      expect(result.cableSpreadPercent).toBeCloseTo(5.0, 1);

      // Equivalent pesos: 10000 * 1200 = $12.000.000
      // In CCL: 12.000.000 / 1260 = ~9523.81 USD
      expect(result.grossCclReceivedUsd).toBeCloseTo(9523.81, 1);

      // Total commission 0.5%: 0.005 * 9523.81 = ~47.62 USD
      expect(result.totalCommissionUsd).toBeCloseTo(47.62, 1);
      expect(result.netCclReceivedUsd).toBeCloseTo(9523.81 - 47.62, 1);
    });

    it('guards against division by zero when prices are invalid', () => {
      const result = ArbitrageCalculator.calculateCableArbitrage({
        initialMepAmountUsd: 5000,
        mepPrice: 0,
        cclPrice: 0,
        alycCommissionPercent: 0.5,
        parkingDays: 0,
      });

      expect(result.grossCclReceivedUsd).toBe(0);
      expect(result.netCclReceivedUsd).toBe(0);
      expect(result.cableSpreadPercent).toBe(0);
    });
  });

  describe('calculateCryptoArbitrage', () => {
    it('computes net profit when arbitrating USDT into MEP', () => {
      const result = ArbitrageCalculator.calculateCryptoArbitrage({
        initialArs: 1200000,
        usdtBuyPrice: 1200, // buys 1000 USDT
        mepSellPrice: 1230, // 1000 * 1230 = 1.230.000
        platformFeePercent: 0.2, // 0.2% on 1.230.000 = 2.460
      });

      expect(result.usdtPurchased).toBe(1000);
      expect(result.grossMepArs).toBe(1230000);
      expect(result.feeAmountArs).toBe(2460);
      expect(result.netMepArs).toBe(1227540);
      expect(result.netProfitArs).toBe(27540);
      expect(result.netReturnPercent).toBeCloseTo(2.295, 2);
    });
  });
});
