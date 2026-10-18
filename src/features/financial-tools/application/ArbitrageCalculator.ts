import {
  CurrencyPricePoint,
  CurrencyType,
  CrossSpread,
  CableArbitrageInput,
  CableArbitrageResult,
  CryptoArbitrageInput,
  CryptoArbitrageResult,
} from '../domain/ArbitrageModels';

export class ArbitrageCalculator {
  /**
   * Calcula la matriz de brechas relativas contra una divisa base seleccionada
   */
  static calculateCrossSpreads(
    prices: readonly CurrencyPricePoint[],
    baseCode: CurrencyType
  ): readonly CrossSpread[] {
    const base = prices.find((p) => p.code === baseCode);
    if (!base || base.sellPrice <= 0) {
      return [];
    }

    const spreads: CrossSpread[] = [];

    for (const target of prices) {
      if (target.code === baseCode) continue;

      const spreadAmount = Number((target.sellPrice - base.sellPrice).toFixed(2));
      const spreadPercent = Number(
        (((target.sellPrice - base.sellPrice) / base.sellPrice) * 100).toFixed(2)
      );

      spreads.push({
        fromCode: base.code,
        toCode: target.code,
        fromLabel: base.label,
        toLabel: target.label,
        spreadAmount,
        spreadPercent,
      });
    }

    return spreads;
  }

  /**
   * Simula la operatoria de Canje / Cable (Dólar MEP ➔ Dólar Cable CCL)
   */
  static calculateCableArbitrage(input: CableArbitrageInput): CableArbitrageResult {
    if (
      input.mepPrice <= 0 ||
      input.cclPrice <= 0 ||
      input.initialMepAmountUsd <= 0
    ) {
      return {
        grossCclReceivedUsd: 0,
        netCclReceivedUsd: 0,
        totalCommissionUsd: 0,
        cableSpreadPercent: 0,
        netSpreadPercent: 0,
        effectiveCostInArsPerCclUsd: 0,
      };
    }

    const cableSpreadPercent = Number(
      (((input.cclPrice - input.mepPrice) / input.mepPrice) * 100).toFixed(2)
    );

    const equivalentArs = input.initialMepAmountUsd * input.mepPrice;
    const grossCclReceivedUsd = Number((equivalentArs / input.cclPrice).toFixed(2));
    const totalCommissionUsd = Number(
      ((input.alycCommissionPercent / 100) * grossCclReceivedUsd).toFixed(2)
    );
    const netCclReceivedUsd = Number(
      (grossCclReceivedUsd - totalCommissionUsd).toFixed(2)
    );

    const netSpreadPercent = Number(
      (
        ((input.initialMepAmountUsd - netCclReceivedUsd) /
          input.initialMepAmountUsd) *
        100
      ).toFixed(2)
    );

    const effectiveCostInArsPerCclUsd = Number(
      (equivalentArs / (netCclReceivedUsd || 1)).toFixed(2)
    );

    return {
      grossCclReceivedUsd,
      netCclReceivedUsd,
      totalCommissionUsd,
      cableSpreadPercent,
      netSpreadPercent,
      effectiveCostInArsPerCclUsd,
    };
  }

  /**
   * Simula el arbitraje Dólar Cripto (USDT) ➔ Dólar MEP
   */
  static calculateCryptoArbitrage(input: CryptoArbitrageInput): CryptoArbitrageResult {
    if (input.usdtBuyPrice <= 0 || input.initialArs <= 0) {
      return {
        usdtPurchased: 0,
        grossMepArs: 0,
        netMepArs: 0,
        feeAmountArs: 0,
        netProfitArs: 0,
        netReturnPercent: 0,
      };
    }

    const usdtPurchased = Number((input.initialArs / input.usdtBuyPrice).toFixed(2));
    const grossMepArs = Number((usdtPurchased * input.mepSellPrice).toFixed(2));
    const feeAmountArs = Number(
      ((input.platformFeePercent / 100) * grossMepArs).toFixed(2)
    );
    const netMepArs = Number((grossMepArs - feeAmountArs).toFixed(2));
    const netProfitArs = Number((netMepArs - input.initialArs).toFixed(2));
    const netReturnPercent = Number(
      ((netProfitArs / input.initialArs) * 100).toFixed(3)
    );

    return {
      usdtPurchased,
      grossMepArs,
      netMepArs,
      feeAmountArs,
      netProfitArs,
      netReturnPercent,
    };
  }
}
