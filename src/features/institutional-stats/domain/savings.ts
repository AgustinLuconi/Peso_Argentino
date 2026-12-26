export type SavingsKind = 'account' | 'fund' | 'term';

export interface SavingsOption {
  readonly id: string;
  readonly name: string;
  readonly kind: SavingsKind;
  /** Tasa nominal anual, en porcentaje. */
  readonly tna: number;
  /** Si existe, la tasa vale solo para montos entre el mínimo y el tope. */
  readonly minimum: number | null;
  /** Monto máximo que genera intereses. */
  readonly limit: number | null;
  readonly note: string | null;
  readonly date: string | null;
}

export interface RankedOption extends SavingsOption {
  /** Pesos que genera el monto en 30 días. */
  readonly gain: number;
  /** El monto supera el tope: el excedente no rinde. */
  readonly isCapped: boolean;
}

export const SAVINGS_DAYS = 30;

/** Ordena por lo que gana ese monto en 30 días, sin intereses sobre lo que excede el tope. */
export const rankSavings = (options: readonly SavingsOption[], amount: number): RankedOption[] =>
  options
    .filter((o) => o.minimum === null || (amount >= o.minimum && (o.limit === null || amount <= o.limit)))
    .map((o) => {
      const isCapped = o.limit !== null && amount > o.limit;
      const base = isCapped && o.limit !== null ? o.limit : amount;
      return { ...o, isCapped, gain: (base * o.tna * SAVINGS_DAYS) / 36_500 };
    })
    .sort((a, b) => b.gain - a.gain || b.tna - a.tna || a.name.localeCompare(b.name));
