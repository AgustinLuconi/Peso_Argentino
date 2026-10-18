import { describe, it, expect } from 'vitest';
import { RealRateProjectorCalculator } from '../application/RealRateProjectorCalculator';
import { InstrumentInput, InflationScenario } from '../domain/RealRateModels';

describe('RealRateProjectorCalculator', () => {
  describe('calculateFisherRealRate', () => {
    it('calculates the exact real rate according to the Fisher Equation', () => {
      // Nominal rate: 3.0% (0.03), Inflation: 2.0% (0.02)
      // r = (1.03 / 1.02) - 1 = 0.0098039 -> 0.98%
      const realRate = RealRateProjectorCalculator.calculateFisherRealRate(3.0, 2.0);
      expect(realRate).toBeCloseTo(0.98, 2);
    });

    it('returns negative real rate when inflation exceeds nominal rate', () => {
      // Nominal: 2.0%, Inflation: 4.0%
      // r = (1.02 / 1.04) - 1 = -0.01923 -> -1.92%
      const realRate = RealRateProjectorCalculator.calculateFisherRealRate(2.0, 4.0);
      expect(realRate).toBeLessThan(0);
      expect(realRate).toBeCloseTo(-1.92, 2);
    });
  });

  describe('calculateTem and calculateTea', () => {
    it('converts TNA to TEM (30 days basis)', () => {
      // TNA 36.5% -> TEM = (36.5 * 30) / 365 = 3.0%
      const tem = RealRateProjectorCalculator.calculateTem(36.5);
      expect(tem).toBeCloseTo(3.0, 4);
    });

    it('converts TEM to TEA', () => {
      // TEM 3.0% -> TEA = (1.03)^12 - 1 = 0.42576 -> ~42.58%
      const tea = RealRateProjectorCalculator.calculateTea(3.0);
      expect(tea).toBeCloseTo(42.58, 1);
    });
  });

  describe('projectInstruments', () => {
    const instruments: readonly InstrumentInput[] = [
      { id: 'plazo_fijo', name: 'Plazo Fijo BNA', tnaOrAnnualRate: 37.0 },
      { id: 'lecap', name: 'Lecap S15O4 (Tesoro)', tnaOrAnnualRate: 39.5 },
      { id: 'bono_cer', name: 'Bono CER Boncer TX26', tnaOrAnnualRate: 0, isInflationLinked: true, cerExtraSpreadPercent: 7.0 },
    ];

    const scenario: InflationScenario = {
      monthlyRate: 2.1,
      label: 'Proyección REM BCRA',
      source: 'rem_bcra',
    };

    it('projects nominal and real capital for 30 days', () => {
      const initialCapital = 1000000;
      const projections = RealRateProjectorCalculator.projectInstruments(
        instruments,
        scenario,
        initialCapital,
        30
      );

      expect(projections).toHaveLength(3);

      const plazoFijo = projections.find((p) => p.id === 'plazo_fijo');
      expect(plazoFijo).toBeDefined();
      expect(plazoFijo?.nominalMonthlyTem).toBeGreaterThan(2.5);
      expect(plazoFijo?.projectedNominalCapital).toBeGreaterThan(initialCapital);
      expect(plazoFijo?.realMonthlyRate).toBeGreaterThan(0); // TNA 37% -> TEM 3.04% > 2.1%

      const lecap = projections.find((p) => p.id === 'lecap');
      expect(lecap).toBeDefined();
      expect(lecap?.nominalMonthlyTem).toBeGreaterThan(plazoFijo!.nominalMonthlyTem);

      const bonoCer = projections.find((p) => p.id === 'bono_cer');
      expect(bonoCer).toBeDefined();
      expect(bonoCer?.realMonthlyRate).toBeGreaterThan(0);
    });
  });
});
