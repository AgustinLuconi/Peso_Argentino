/** Dato publicado por una fuente oficial, con el anterior y su fecha. */
export interface Indicator {
  readonly value: number;
  readonly previous: number | null;
  /** AAAA-MM-DD */
  readonly date: string;
  /** Últimos valores en orden cronológico. */
  readonly series: readonly number[];
}

/** Respuesta de `/macro/overview`. `null` significa que la fuente no respondió. */
export interface MacroOverview {
  readonly version: 2;
  readonly countryRisk: Indicator | null;
  readonly monthlyInflation: Indicator | null;
  readonly yearlyInflation: Indicator | null;
  /** Mediana de expectativas para los próximos 12 meses, en porcentaje acumulado. */
  readonly expectedInflation: Indicator | null;
  readonly nextInflationDate: string | null;
  readonly uva: Indicator | null;
  /** Millones de dólares */
  readonly reserves: Indicator | null;
  /** Millones de pesos */
  readonly monetaryBase: Indicator | null;
  readonly publicCash: Indicator | null;
  readonly bankCash: Indicator | null;
  readonly bankAccounts: Indicator | null;
  /** Millones de dólares */
  readonly privateUsdDeposits: Indicator | null;
  /** Tasas nominales anuales */
  readonly rates: {
    readonly deposits30: Indicator | null;
    readonly badlar: Indicator | null;
    readonly tm20: Indicator | null;
    readonly tamar: Indicator | null;
  };
}

export const changePercent = (indicator: Pick<Indicator, 'value' | 'previous'>): number | undefined =>
  indicator.previous ? (indicator.value / indicator.previous - 1) * 100 : undefined;

/** "22/12" */
export const shortDay = (isoDate: string): string => isoDate.split('-').reverse().slice(0, 2).join('/');

/** "noviembre" */
export const monthName = (isoDate: string): string =>
  new Date(`${isoDate}T12:00:00`).toLocaleDateString('es-AR', { month: 'long' });
