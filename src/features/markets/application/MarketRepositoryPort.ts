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

export interface AssetAnalysis extends MarketAsset {
  readonly context: SectorContext | null;
}

/** Las dos consultas fallan con un error si no hay datos reales. No hay valores de respaldo. */
export interface MarketRepositoryPort {
  getMarketData(): Promise<MarketData>;
  getAssetAnalysis(ticker: string): Promise<AssetAnalysis>;
}
