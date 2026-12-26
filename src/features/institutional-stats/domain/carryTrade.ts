export interface CarryInput {
  /** Pesos a invertir. */
  readonly amount: number;
  readonly days: number;
  /** Tasa efectiva anual de la Lecap, en porcentaje. */
  readonly lecapTea: number;
  /** Tasa nominal anual del plazo fijo a 30 días, en porcentaje. */
  readonly termTna: number;
  /** Inflación mensual esperada, en porcentaje. */
  readonly monthlyInflation: number;
  /** Dólar MEP al entrar y al salir. */
  readonly entryDollar: number;
  readonly exitDollar: number;
}

export interface CarryResult {
  readonly lecapFinal: number;
  readonly lecapYield: number;
  readonly termFinal: number;
  readonly termYield: number;
  /** Rendimiento de la Lecap por encima de la inflación, en porcentaje. */
  readonly realYield: number;
  readonly dollarsIn: number;
  readonly dollarsOut: number;
  readonly dollarYield: number;
  /** Dólar al vencimiento con el que la operación no gana ni pierde en dólares. */
  readonly breakEvenDollar: number;
}

export const simulateCarry = (input: CarryInput): CarryResult => {
  const { amount, days, entryDollar, exitDollar } = input;
  const lecap = Math.pow(1 + input.lecapTea / 100, days / 365);
  // El plazo fijo se renueva cada 30 días con la misma tasa
  const term = Math.pow(1 + (input.termTna * 30) / 36_500, days / 30);
  const prices = Math.pow(1 + input.monthlyInflation / 100, days / 30);
  const dollarsIn = amount / entryDollar;
  const dollarsOut = (amount * lecap) / exitDollar;
  return {
    lecapFinal: amount * lecap,
    lecapYield: (lecap - 1) * 100,
    termFinal: amount * term,
    termYield: (term - 1) * 100,
    realYield: (lecap / prices - 1) * 100,
    dollarsIn,
    dollarsOut,
    dollarYield: (((entryDollar * lecap) / exitDollar) - 1) * 100,
    breakEvenDollar: entryDollar * lecap,
  };
};
