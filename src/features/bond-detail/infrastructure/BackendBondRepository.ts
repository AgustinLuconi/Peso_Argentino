import { API_CONFIG } from '@core/config/api.config';
import { smartCache } from '@core/infrastructure/SmartCacheAdapter';
import { BondRepositoryPort } from '../application/BondRepositoryPort';
import { BondDetail, CashFlowItem } from '../domain/BondDetail';

interface BondResponse {
  readonly version?: number;
  readonly ticker: string;
  readonly name: string;
  readonly isin: string | null;
  readonly law: string;
  readonly issuer: string;
  readonly emissionDate: string;
  readonly maturityDate: string;
  readonly currentPriceUsd: number;
  readonly currentPriceArs: number | null;
  readonly currentPriceCable: number | null;
  readonly tirPercent: number;
  readonly parityPercent: number;
  readonly modifiedDurationYears: number;
  readonly couponPercent: number;
  readonly technicalValueUsd: number;
  readonly accruedInterestUsd: number;
  readonly counterpart: { readonly ticker: string; readonly parityPercent: number } | null;
  readonly source: string;
  readonly asOf: string;
  readonly cashFlows: readonly {
    readonly paymentDate: string;
    readonly amortizationPercent: number;
    readonly interestRateAnnualPercent: number;
    readonly amortizationAmountUsd: number;
    readonly interestAmountUsd: number;
    readonly totalCashFlowUsd: number;
    readonly residualPrincipalUsd: number;
    readonly status: CashFlowItem['status'];
  }[];
}

const CACHE_MS = 45_000;
const TIMEOUT_MS = 90_000;

/** Falla con un error si no hay un precio real. No hay valores de respaldo. */
export class BackendBondRepository implements BondRepositoryPort {
  getBondByTicker(ticker: string): Promise<BondDetail> {
    return smartCache.getOrFetch<BondDetail>(
      `bond_v2_${ticker}`,
      async () => {
        const res = await fetch(API_CONFIG.getEndpoint(`/api/v1/bonds/${ticker}`), {
          signal: AbortSignal.timeout(TIMEOUT_MS),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const { data: d }: { data?: BondResponse } = await res.json();
        if (d?.version !== 2) throw new Error('El servidor todavía no tiene los datos nuevos');

        return new BondDetail({
          ticker: d.ticker,
          isin: d.isin,
          name: d.name,
          issuer: d.issuer,
          law: d.law,
          issueDate: d.emissionDate,
          maturityDate: d.maturityDate,
          priceArs: d.currentPriceArs,
          priceMep: d.currentPriceUsd,
          priceCable: d.currentPriceCable,
          parity: d.parityPercent,
          tir: d.tirPercent,
          modifiedDuration: d.modifiedDurationYears,
          couponRate: d.couponPercent,
          technicalValue: d.technicalValueUsd,
          accruedInterest: d.accruedInterestUsd,
          counterpart: d.counterpart && { ticker: d.counterpart.ticker, parity: d.counterpart.parityPercent },
          source: d.source,
          asOf: d.asOf,
          cashFlows: d.cashFlows.map((cf) => ({
            paymentDate: cf.paymentDate,
            interestRate: cf.interestRateAnnualPercent,
            interestAmountUsd: cf.interestAmountUsd,
            amortizationPercent: cf.amortizationPercent,
            amortizationAmountUsd: cf.amortizationAmountUsd,
            totalCashFlowUsd: cf.totalCashFlowUsd,
            remainingCapitalPercent: cf.residualPrincipalUsd,
            status: cf.status,
          })),
        });
      },
      CACHE_MS
    );
  }
}
