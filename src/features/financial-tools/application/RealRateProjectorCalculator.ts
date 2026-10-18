import {
  InstrumentInput,
  InflationScenario,
  InvestmentHorizonDays,
  InstrumentProjection,
} from '../domain/RealRateModels';

export class RealRateProjectorCalculator {
  /**
   * Calcula la Tasa Real según la Ecuación de Fisher:
   * (1 + r) = (1 + i) / (1 + π) => r = ((1 + i) / (1 + π) - 1) * 100
   */
  static calculateFisherRealRate(
    nominalRatePercent: number,
    inflationPercent: number
  ): number {
    const nominalDec = nominalRatePercent / 100;
    const inflationDec = inflationPercent / 100;
    const realDec = (1 + nominalDec) / (1 + inflationDec) - 1;
    return Number((realDec * 100).toFixed(4));
  }

  /**
   * Convierte Tasa Nominal Anual (TNA) a Tasa Efectiva Mensual (TEM, base 30 días)
   */
  static calculateTem(tnaPercent: number, days: number = 30): number {
    return Number(((tnaPercent * days) / 365).toFixed(4));
  }

  /**
   * Convierte TEM a Tasa Efectiva Anual (TEA) con capitalización mensual
   */
  static calculateTea(temPercent: number): number {
    const teaDec = Math.pow(1 + temPercent / 100, 12) - 1;
    return Number((teaDec * 100).toFixed(4));
  }

  /**
   * Proyecta el retorno nominal y la preservación de poder adquisitivo real
   * para una lista de instrumentos según el escenario inflacionario y plazo
   */
  static projectInstruments(
    instruments: readonly InstrumentInput[],
    scenario: InflationScenario,
    initialCapital: number,
    horizonDays: InvestmentHorizonDays = 30
  ): readonly InstrumentProjection[] {
    const periodsInMonths = horizonDays / 30;

    return instruments.map((inst) => {
      let nominalMonthlyTem: number;
      let realMonthlyRate: number;

      if (inst.isInflationLinked) {
        // Bono CER indexado: Rinde inflación del mes + spread cupón anualizado prorrateado
        const monthlyCerSpreadDec = (inst.cerExtraSpreadPercent || 0) / 12 / 100;
        const monthlyInflationDec = scenario.monthlyRate / 100;
        const monthlyReturnDec = (1 + monthlyInflationDec) * (1 + monthlyCerSpreadDec) - 1;

        nominalMonthlyTem = Number((monthlyReturnDec * 100).toFixed(4));
        realMonthlyRate = Number((monthlyCerSpreadDec * 100).toFixed(4));
      } else {
        nominalMonthlyTem = this.calculateTem(inst.tnaOrAnnualRate);
        realMonthlyRate = this.calculateFisherRealRate(
          nominalMonthlyTem,
          scenario.monthlyRate
        );
      }

      const nominalTea = this.calculateTea(nominalMonthlyTem);
      const realAnnualRate = Number(
        ((Math.pow(1 + realMonthlyRate / 100, 12) - 1) * 100).toFixed(4)
      );

      const projectedNominalCapital = Number(
        (initialCapital * Math.pow(1 + nominalMonthlyTem / 100, periodsInMonths)).toFixed(2)
      );

      const projectedRealCapital = Number(
        (initialCapital * Math.pow(1 + realMonthlyRate / 100, periodsInMonths)).toFixed(2)
      );

      const netPurchasingPowerChangePercent = Number(
        (((projectedRealCapital - initialCapital) / initialCapital) * 100).toFixed(3)
      );

      return {
        id: inst.id,
        name: inst.name,
        nominalMonthlyTem,
        nominalTea,
        realMonthlyRate,
        realAnnualRate,
        projectedNominalCapital,
        projectedRealCapital,
        netPurchasingPowerChangePercent,
      };
    });
  }
}
