export type AssetCategory =
  | 'panel-lider'
  | 'panel-general'
  | 'adrs'
  | 'cedears'
  | 'bonos-usd'
  | 'bonos-pesos'
  | 'bonos-extranjeros'
  | 'commodities'
  | 'cripto-divisas';

/** `null` significa que ninguna fuente tiene el dato: se muestra "Sin datos", nunca un valor de relleno. */
export interface MarketAsset {
  readonly ticker: string;
  readonly name: string;
  readonly category: AssetCategory;
  readonly currency: 'ARS' | 'USD';
  /** `percent`: el valor es una tasa, no un precio. */
  readonly unit?: 'percent';
  readonly price: number | null;
  readonly variation24h: number | null;
  readonly variationMonth: number | null;
  readonly variationYear: number | null;
  readonly high52w: number | null;
  readonly low52w: number | null;
  readonly rsi14: number | null;
  readonly source: string | null;
  /** Fecha ISO del dato. */
  readonly asOf: string | null;
  readonly maturityDate?: string;
  readonly legislation?: 'ARGENTINA' | 'NEW_YORK';
  readonly tirPercent?: number;
  readonly parityPercent?: number;
  readonly modifiedDurationYears?: number;
  readonly couponPercent?: number;
  readonly tna?: number;
  readonly tem?: number;
  readonly tea?: number;
}

/** Lecap o Boncap: letra a tasa fija con todos sus rendimientos. */
export interface FixedRateLetra extends MarketAsset {
  readonly price: number;
  readonly maturityDate: string;
  readonly tna: number;
  readonly tem: number;
  readonly tea: number;
  readonly daysToMaturity: number;
}

const DAY_MS = 86_400_000;

export const daysUntil = (localDate: string, now: Date = new Date()): number => {
  const [day, month, year] = localDate.split('/').map(Number);
  const today = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.round((Date.UTC(year, month - 1, day) - today) / DAY_MS);
};

export const selectLetras = (assets: readonly MarketAsset[], now: Date = new Date()): FixedRateLetra[] =>
  assets.flatMap((a) => {
    const { price, maturityDate, tna, tem, tea } = a;
    if (price === null || !maturityDate || tna === undefined || tem === undefined || tea === undefined) return [];
    const daysToMaturity = daysUntil(maturityDate, now);
    return daysToMaturity > 0 ? [{ ...a, price, maturityDate, tna, tem, tea, daysToMaturity }] : [];
  });

/** Rendimiento total, en porcentaje, de mantener la letra hasta el vencimiento. */
export const returnToMaturity = (letra: Pick<FixedRateLetra, 'tea' | 'daysToMaturity'>): number =>
  (Math.pow(1 + letra.tea / 100, letra.daysToMaturity / 365) - 1) * 100;
