import { Percentage } from '@core/domain/Percentage';

export interface MacroKpiProps {
  id: string;
  title: string;
  value: string;
  numericValue: number;
  /** Contra el dato anterior, en porcentaje. */
  variation?: number;
  period: string;
  historicalSeries: number[];
}

export class MacroKpi {
  readonly id: string;
  readonly title: string;
  readonly value: string;
  readonly numericValue: number;
  readonly variation?: Percentage;
  readonly period: string;
  readonly historicalSeries: number[];

  constructor(props: MacroKpiProps) {
    this.id = props.id;
    this.title = props.title;
    this.value = props.value;
    this.numericValue = props.numericValue;
    this.variation = props.variation !== undefined ? Percentage.of(props.variation) : undefined;
    this.period = props.period;
    this.historicalSeries = props.historicalSeries;
  }
}
