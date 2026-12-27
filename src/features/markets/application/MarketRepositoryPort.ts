import { MarketAsset } from '../domain/MarketAsset';

export interface MarketIndexData {
  readonly name: string;
  readonly value: number | null;
  readonly currency: 'ARS' | 'USD' | null;
  readonly variation24h: number | null;
  readonly asOf: string | null;
}

export interface MarketData {
  readonly indices: readonly MarketIndexData[];
  readonly assets: readonly MarketAsset[];
  /** Activos cuyo historial todavía se está descargando en el servidor. */
  readonly pendingHistory: number;
}

/** Texto editorial del sector; no proviene de datos de mercado. */
export interface SectorContext {
  readonly sector: string;
  readonly summary: string;
  readonly drivers: readonly string[];
  readonly risks: readonly string[];
}

export interface PricePoint {
  /** AAAA-MM-DD */
  readonly date: string;
  readonly close: number;
  /** En dólares contado con liquidación. `null` si no se conoce o el activo ya cotiza en dólares. */
  readonly closeUsd: number | null;
}

export interface AssetAnalysis extends MarketAsset {
  readonly context: SectorContext | null;
  /** Cierres diarios del último año. */
  readonly history: readonly PricePoint[];
}

/** Las dos consultas fallan con un error si no hay datos reales. No hay valores de respaldo. */
export interface MarketRepositoryPort {
  getMarketData(): Promise<MarketData>;
  getAssetAnalysis(ticker: string): Promise<AssetAnalysis>;
}
