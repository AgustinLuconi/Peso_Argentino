import { Money } from '@core/domain/Money';
import { Percentage } from '@core/domain/Percentage';

export interface CashFlowItem {
  paymentDate: string;
  interestRate: number; // e.g. 0.75%
  interestAmountUsd: number;
  amortizationPercent: number;
  amortizationAmountUsd: number;
  totalCashFlowUsd: number;
  remainingCapitalPercent: number;
  status: 'paid' | 'upcoming' | 'future';
}

export interface BondDetailProps {
  ticker: string;
  isin: string | null;
  name: string;
  issuer: string;
  law: string;
  issueDate: string;
  maturityDate: string;
  /** `null` si no hubo precio en pesos o en dólar cable. */
  priceArs: number | null;
  priceMep: number;
  priceCable: number | null;
  parity: number;
  tir: number;
  modifiedDuration: number;
  couponRate: number;
  technicalValue: number;
  accruedInterest: number;
  /** El mismo bono bajo la otra ley. */
  counterpart: { readonly ticker: string; readonly parity: number } | null;
  source: string;
  asOf: string;
  cashFlows: CashFlowItem[];
}

export class BondDetail {
  readonly ticker: string;
  readonly isin: string | null;
  readonly name: string;
  readonly issuer: string;
  readonly law: string;
  readonly issueDate: string;
  readonly maturityDate: string;
  readonly priceArs: Money | null;
  readonly priceMep: Money;
  readonly priceCable: Money | null;
  readonly parity: Percentage;
  readonly tir: Percentage;
  readonly modifiedDuration: number;
  readonly couponRate: Percentage;
  readonly technicalValue: Money;
  readonly accruedInterest: Money;
  readonly counterpart: { readonly ticker: string; readonly parity: number } | null;
  readonly source: string;
  readonly asOf: string;
  readonly cashFlows: CashFlowItem[];

  constructor(props: BondDetailProps) {
    this.ticker = props.ticker;
    this.isin = props.isin;
    this.name = props.name;
    this.issuer = props.issuer;
    this.law = props.law;
    this.issueDate = props.issueDate;
    this.maturityDate = props.maturityDate;
    this.priceArs = props.priceArs === null ? null : Money.of(props.priceArs, 'ARS');
    this.priceMep = Money.of(props.priceMep, 'USD');
    this.priceCable = props.priceCable === null ? null : Money.of(props.priceCable, 'USD');
    this.parity = Percentage.of(props.parity);
    this.tir = Percentage.of(props.tir);
    this.modifiedDuration = props.modifiedDuration;
    this.couponRate = Percentage.of(props.couponRate);
    this.technicalValue = Money.of(props.technicalValue, 'USD');
    this.accruedInterest = Money.of(props.accruedInterest, 'USD');
    this.counterpart = props.counterpart;
    this.source = props.source;
    this.asOf = props.asOf;
    this.cashFlows = props.cashFlows;
  }

  get implicitMepDollar(): number | null {
    return this.priceArs && this.priceMep.amount > 0 ? this.priceArs.amount / this.priceMep.amount : null;
  }

  get implicitCclDollar(): number | null {
    return this.priceArs && this.priceCable && this.priceCable.amount > 0
      ? this.priceArs.amount / this.priceCable.amount
      : null;
  }

  /** Cuánto más caro es el dólar cable que el MEP. */
  get canjeRatio(): Percentage | null {
    return this.implicitCclDollar && this.implicitMepDollar
      ? Percentage.fromRatio(this.implicitCclDollar / this.implicitMepDollar - 1)
      : null;
  }
}
