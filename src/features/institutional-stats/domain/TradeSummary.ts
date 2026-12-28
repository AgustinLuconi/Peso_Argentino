/** Montos en millones de dólares. */
export interface TradeFlow {
  readonly value: number;
  /** Contra el mismo período del año anterior, en %. */
  readonly yearChange: number | null;
}

export interface TradePeriod {
  readonly exports: TradeFlow;
  readonly imports: TradeFlow;
  readonly balance: number;
}

export interface TradeSummary {
  /** AAAA-MM del último mes publicado. */
  readonly period: string;
  readonly month: TradePeriod;
  readonly yearToDate: TradePeriod | null;
  readonly series: readonly { readonly period: string; readonly balance: number }[];
}
