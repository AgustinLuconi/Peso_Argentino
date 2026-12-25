import { buildSchedule, computeBondMetrics, SOVEREIGN_BONDS } from '../markets/bondMath';
import { getPanel } from '../markets/marketSources';

export interface CashFlowItemDto {
  readonly paymentDate: string;
  readonly amortizationPercent: number;
  readonly interestRateAnnualPercent: number;
  readonly amortizationAmountUsd: number;
  readonly interestAmountUsd: number;
  readonly totalCashFlowUsd: number;
  readonly residualPrincipalUsd: number;
  readonly status: 'paid' | 'upcoming' | 'future';
}

export interface BondDetailDto {
  readonly version: 2;
  readonly ticker: string;
  readonly name: string;
  readonly isin: string | null;
  readonly law: string;
  readonly issuer: string;
  readonly emissionDate: string;
  readonly maturityDate: string;
  readonly currentPriceUsd: number;
  /** `null` si no hubo precio en pesos o en dólar cable. */
  readonly currentPriceArs: number | null;
  readonly currentPriceCable: number | null;
  readonly tirPercent: number;
  readonly parityPercent: number;
  readonly modifiedDurationYears: number;
  readonly couponPercent: number;
  readonly technicalValueUsd: number;
  readonly accruedInterestUsd: number;
  /** El mismo bono bajo la otra ley. */
  readonly counterpart: { readonly ticker: string; readonly parityPercent: number } | null;
  readonly source: 'data912';
  readonly asOf: string;
  readonly cashFlows: readonly CashFlowItemDto[];
}

const toLocalDate = (iso: string) => iso.split('-').reverse().join('/');

export class BondDetailService {
  static async getBondDetail(ticker: string): Promise<BondDetailDto | null> {
    const bond = SOVEREIGN_BONDS.find((b) => b.ticker === ticker.trim().toUpperCase());
    const panel = await getPanel('arg_bonds');
    const price = bond && panel?.data.get(`${bond.ticker}D`)?.price;
    if (!bond || !panel || !price) return null;

    const metrics = computeBondMetrics(bond.year, price);
    if (!metrics) return null;

    const today = new Date().toISOString().slice(0, 10);
    const schedule = buildSchedule(bond.year);
    const nextDate = schedule.find((p) => p.date > today)?.date;

    const twin = SOVEREIGN_BONDS.find((b) => b.year === bond.year && b.law !== bond.law);
    const twinPrice = twin && panel.data.get(`${twin.ticker}D`)?.price;
    const twinMetrics = twin && twinPrice ? computeBondMetrics(twin.year, twinPrice) : null;

    return {
      version: 2,
      ticker: bond.ticker,
      name: `${bond.law === 'ARGENTINA' ? 'Bonar' : 'Global'} en dólares ${bond.year}`,
      isin: bond.isin ?? null,
      law: bond.law === 'ARGENTINA' ? 'Ley argentina' : 'Ley de Nueva York',
      issuer: 'República Argentina',
      emissionDate: '04/09/2020',
      maturityDate: toLocalDate(schedule[schedule.length - 1].date),
      currentPriceUsd: price,
      currentPriceArs: panel.data.get(bond.ticker)?.price ?? null,
      currentPriceCable: panel.data.get(`${bond.ticker}C`)?.price ?? null,
      tirPercent: metrics.tir,
      parityPercent: metrics.parity,
      modifiedDurationYears: metrics.modifiedDuration,
      couponPercent: metrics.currentCoupon,
      technicalValueUsd: metrics.technicalValue,
      accruedInterestUsd: metrics.accruedInterest,
      counterpart: twin && twinMetrics ? { ticker: twin.ticker, parityPercent: twinMetrics.parity } : null,
      source: 'data912',
      asOf: panel.asOf,
      cashFlows: schedule.map((p) => ({
        paymentDate: toLocalDate(p.date),
        amortizationPercent: p.amortization,
        interestRateAnnualPercent: p.annualRate,
        amortizationAmountUsd: p.amortization,
        interestAmountUsd: p.interest,
        totalCashFlowUsd: p.interest + p.amortization,
        residualPrincipalUsd: p.residualAfter,
        status: p.date <= today ? 'paid' : p.date === nextDate ? 'upcoming' : 'future',
      })),
    };
  }
}
