export type CurrencyType = 'oficial' | 'blue' | 'mep' | 'ccl' | 'cripto' | 'mayorista';

export interface CurrencyPricePoint {
  readonly code: CurrencyType;
  readonly label: string;
  readonly buyPrice: number;
  readonly sellPrice: number;
}

export interface CrossSpread {
  readonly fromCode: CurrencyType;
  readonly toCode: CurrencyType;
  readonly fromLabel: string;
  readonly toLabel: string;
  readonly spreadAmount: number;
  readonly spreadPercent: number;
}

export interface CableArbitrageInput {
  readonly initialMepAmountUsd: number;
  readonly mepPrice: number;
  readonly cclPrice: number;
  readonly alycCommissionPercent: number;
  readonly parkingDays: number;
}

export interface CableArbitrageResult {
  readonly grossCclReceivedUsd: number;
  readonly netCclReceivedUsd: number;
  readonly totalCommissionUsd: number;
  readonly cableSpreadPercent: number;
  readonly netSpreadPercent: number;
  readonly effectiveCostInArsPerCclUsd: number;
}

export interface CryptoArbitrageInput {
  readonly initialArs: number;
  readonly usdtBuyPrice: number;
  readonly mepSellPrice: number;
  readonly platformFeePercent: number;
}

export interface CryptoArbitrageResult {
  readonly usdtPurchased: number;
  readonly grossMepArs: number;
  readonly netMepArs: number;
  readonly feeAmountArs: number;
  readonly netProfitArs: number;
  readonly netReturnPercent: number;
}
