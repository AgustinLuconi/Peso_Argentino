/**
 * Bonos en dólares del canje 2020. Condiciones de emisión: Decreto 676/2020, anexo II,
 * y Ley 27.556, anexo III. Los de ley argentina y extranjera tienen los mismos pagos.
 */
interface BondTerms {
  /** Tasa anual vigente hasta cada fecha, inclusive. */
  readonly coupons: readonly (readonly [until: string, annualRate: number])[];
  readonly firstAmortization: string;
  readonly maturity: string;
  /** Porcentaje del capital original en cada cuota; si falta, son cuotas iguales. */
  readonly amortizations?: readonly number[];
}

const TERMS = {
  2029: { coupons: [['2029-07-09', 1]], firstAmortization: '2025-01-09', maturity: '2029-07-09' },
  2030: {
    coupons: [['2021-07-09', 0.125], ['2023-07-09', 0.5], ['2027-07-09', 0.75], ['2030-07-09', 1.75]],
    firstAmortization: '2024-07-09',
    maturity: '2030-07-09',
    amortizations: [4, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8, 8],
  },
  2035: {
    coupons: [
      ['2021-07-09', 0.125], ['2022-07-09', 1.125], ['2023-07-09', 1.5], ['2024-07-09', 3.625],
      ['2027-07-09', 4.125], ['2028-07-09', 4.75], ['2035-07-09', 5],
    ],
    firstAmortization: '2031-01-09',
    maturity: '2035-07-09',
  },
  2038: {
    coupons: [['2021-07-09', 0.125], ['2022-07-09', 2], ['2023-07-09', 3.875], ['2024-07-09', 4.25], ['2038-01-09', 5]],
    firstAmortization: '2027-07-09',
    maturity: '2038-01-09',
  },
  2041: {
    coupons: [['2021-07-09', 0.125], ['2022-07-09', 2.5], ['2029-07-09', 3.5], ['2041-07-09', 4.875]],
    firstAmortization: '2028-01-09',
    maturity: '2041-07-09',
  },
  2046: {
    coupons: [
      ['2021-07-09', 0.125], ['2022-07-09', 1.125], ['2023-07-09', 1.5], ['2024-07-09', 3.625],
      ['2027-07-09', 4.125], ['2028-07-09', 4.375], ['2046-07-09', 5],
    ],
    firstAmortization: '2025-01-09',
    maturity: '2046-07-09',
  },
} as const satisfies Record<number, BondTerms>;

export interface SovereignBond {
  readonly ticker: string;
  readonly law: 'ARGENTINA' | 'NEW_YORK';
  readonly year: keyof typeof TERMS;
  readonly isin?: string;
}

export const SOVEREIGN_BONDS: readonly SovereignBond[] = [
  { ticker: 'AL29', law: 'ARGENTINA', year: 2029, isin: 'ARARGE3209Y4' },
  { ticker: 'AL30', law: 'ARGENTINA', year: 2030, isin: 'ARARGE3209S6' },
  { ticker: 'AL35', law: 'ARGENTINA', year: 2035, isin: 'ARARGE3209T4' },
  { ticker: 'AE38', law: 'ARGENTINA', year: 2038 },
  { ticker: 'AL41', law: 'ARGENTINA', year: 2041 },
  { ticker: 'GD29', law: 'NEW_YORK', year: 2029 },
  { ticker: 'GD30', law: 'NEW_YORK', year: 2030, isin: 'US040114HS26' },
  { ticker: 'GD35', law: 'NEW_YORK', year: 2035 },
  { ticker: 'GD38', law: 'NEW_YORK', year: 2038 },
  { ticker: 'GD41', law: 'NEW_YORK', year: 2041 },
  { ticker: 'GD46', law: 'NEW_YORK', year: 2046 },
];

/** Pago por cada 100 de valor nominal original. */
export interface BondPayment {
  readonly date: string;
  readonly annualRate: number;
  readonly interest: number;
  readonly amortization: number;
  readonly residualAfter: number;
}

export interface BondMetrics {
  /** Efectiva anual, en porcentaje. */
  readonly tir: number;
  readonly parity: number;
  readonly technicalValue: number;
  readonly accruedInterest: number;
  readonly modifiedDuration: number;
  readonly residual: number;
  readonly currentCoupon: number;
}

const ISSUE_DATE = '2020-09-04';

/** Días entre fechas con la convención 30/360 que usan estos bonos. */
const days360 = (from: string, to: string): number => {
  const [y1, m1, d1] = from.split('-').map(Number);
  const [y2, m2, d2] = to.split('-').map(Number);
  return (y2 - y1) * 360 + (m2 - m1) * 30 + (Math.min(d2, 30) - Math.min(d1, 30));
};

const yearsBetween = (from: string, to: string): number => (Date.parse(to) - Date.parse(from)) / 86_400_000 / 365;

export const buildSchedule = (year: SovereignBond['year']): BondPayment[] => {
  const terms: BondTerms = TERMS[year];
  const dates: string[] = [];
  for (let y = 2021; y <= year; y++) {
    for (const date of [`${y}-01-09`, `${y}-07-09`]) {
      // El primer cupón fue largo: del 4/9/2020 al 9/7/2021
      if (date >= '2021-07-09' && date <= terms.maturity) dates.push(date);
    }
  }
  const amortizing = dates.filter((d) => d >= terms.firstAmortization).length;

  let residual = 100;
  let previous = ISSUE_DATE;
  let installment = 0;
  return dates.map((date) => {
    const annualRate = terms.coupons.find(([until]) => date <= until)?.[1] ?? 0;
    const interest = (residual * annualRate * days360(previous, date)) / 36_000;
    const amortization =
      date >= terms.firstAmortization ? terms.amortizations?.[installment++] ?? 100 / amortizing : 0;
    residual = Math.max(0, residual - amortization);
    previous = date;
    return { date, annualRate, interest, amortization, residualAfter: residual < 1e-6 ? 0 : residual };
  });
};

/** `price` es el precio de mercado, con intereses corridos, por cada 100 de valor nominal original. */
export const computeBondMetrics = (
  year: SovereignBond['year'],
  price: number,
  today: string = new Date().toISOString().slice(0, 10)
): BondMetrics | null => {
  const schedule = buildSchedule(year);
  const future = schedule.filter((p) => p.date > today);
  if (future.length === 0 || price <= 0) return null;

  const last = schedule[schedule.length - future.length - 1];
  const residual = last?.residualAfter ?? 100;
  const next = future[0];
  const accruedInterest = (residual * next.annualRate * days360(last?.date ?? ISSUE_DATE, today)) / 36_000;
  const technicalValue = residual + accruedInterest;

  const flows = future.map((p) => ({ t: yearsBetween(today, p.date), amount: p.interest + p.amortization }));
  const presentValue = (rate: number) => flows.reduce((sum, f) => sum + f.amount / Math.pow(1 + rate, f.t), 0);

  let low = -0.95;
  let high = 10;
  if (presentValue(low) < price || presentValue(high) > price) return null;
  for (let i = 0; i < 100; i++) {
    const mid = (low + high) / 2;
    if (presentValue(mid) > price) low = mid;
    else high = mid;
  }
  const rate = (low + high) / 2;
  const macaulay = flows.reduce((sum, f) => sum + (f.t * f.amount) / Math.pow(1 + rate, f.t), 0) / price;

  return {
    tir: rate * 100,
    parity: (price / technicalValue) * 100,
    technicalValue,
    accruedInterest,
    modifiedDuration: macaulay / (1 + rate),
    residual,
    currentCoupon: next.annualRate,
  };
};
