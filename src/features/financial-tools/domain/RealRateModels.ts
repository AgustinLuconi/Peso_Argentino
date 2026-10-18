export type InvestmentHorizonDays = 30 | 60 | 90 | 180 | 365;

export type InstrumentType = 'plazo_fijo' | 'lecap' | 'bono_cer';

export interface InflationScenario {
  readonly monthlyRate: number;
  readonly label: string;
  readonly source: 'rem_bcra' | 'indec_ipc' | 'custom';
}

export interface InstrumentInput {
  readonly id: InstrumentType;
  readonly name: string;
  readonly tnaOrAnnualRate: number;
  readonly isInflationLinked?: boolean;
  readonly cerExtraSpreadPercent?: number; // Spread sobre CER si aplica
}

export interface InstrumentProjection {
  readonly id: InstrumentType;
  readonly name: string;
  readonly nominalMonthlyTem: number;
  readonly nominalTea: number;
  readonly realMonthlyRate: number;
  readonly realAnnualRate: number;
  readonly projectedNominalCapital: number;
  readonly projectedRealCapital: number;
  readonly netPurchasingPowerChangePercent: number;
}
