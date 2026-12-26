import { MarketQuote } from '../domain/MarketQuote';
import { MacroKpi } from '../domain/MacroKpi';

export interface DashboardMetricsDto {
  quotes: MarketQuote[];
  /** Solo los indicadores que tienen dato. */
  kpis: MacroKpi[];
}

/** Falla con un error si no hay cotizaciones reales. No hay valores de respaldo. */
export interface DashboardRepositoryPort {
  getDashboardMetrics(): Promise<DashboardMetricsDto>;
}
