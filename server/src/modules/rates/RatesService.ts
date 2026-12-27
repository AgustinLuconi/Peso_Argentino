import { LastGood } from '../../core/cache/LastGood';
import { HttpClient } from '../../core/http/HttpClient';
import { bankName, buildFunds, parseAccounts, parseBanks, SavingsOption } from './savingsOptions';

export interface BankRateDto {
  readonly entidad: string;
  /** En porcentaje. */
  readonly tnaClientes: number;
  /** 0 si el banco no toma plazos fijos de quienes no son clientes. */
  readonly tnaNoClientes: number;
}

export interface SavingsComparison {
  readonly version: 2;
  readonly options: readonly SavingsOption[];
}

const BASE = 'https://api.argentinadatos.com/v1/finanzas';
const cache = new LastGood<readonly SavingsOption[]>(30 * 60 * 1000, 2 * 24 * 60 * 60 * 1000);
const banks = new LastGood<readonly BankRateDto[]>(30 * 60 * 1000, 2 * 24 * 60 * 60 * 1000);

const nonEmpty = <T>(items: readonly T[]): readonly T[] | null => (items.length > 0 ? items : null);
const get = (path: string) => HttpClient.get<unknown>(`${BASE}/${path}`, { timeoutMs: 12_000 });

/** La fuente a veces repite un banco. Se conserva cada uno con su mejor tasa. */
export const withoutRepeats = (rates: readonly BankRateDto[]): readonly BankRateDto[] => {
  const byName = new Map<string, BankRateDto>();
  for (const rate of rates) {
    const known = byName.get(rate.entidad);
    if (!known || rate.tnaClientes > known.tnaClientes) byName.set(rate.entidad, rate);
  }
  return [...byName.values()];
};

export class RatesService {
  /** Plazos fijos a 30 días. Lista vacía si ArgentinaDatos no responde. */
  static async getPlazosFijos(): Promise<readonly BankRateDto[]> {
    const rows = await banks.get('plazo-fijo', async () => nonEmpty(parseBanks(await get('tasas/plazoFijo'))));
    return withoutRepeats((rows ?? []).map((r) => ({ ...r, entidad: bankName(r.entidad) })));
  }

  /** Cuentas remuneradas, fondos de billeteras y plazos fijos. `null` si no respondió ninguna fuente. */
  static async getComparison(): Promise<SavingsComparison | null> {
    const [accounts, funds, terms] = await Promise.all([
      cache.get('cuentas', async () => nonEmpty(parseAccounts(await get('fci/otros/ultimo'), new Date()))),
      cache.get('fondos', async () => {
        const [last, previous] = await Promise.all([
          get('fci/mercadoDinero/ultimo'),
          get('fci/mercadoDinero/penultimo'),
        ]);
        return nonEmpty(buildFunds(last, previous, new Date()));
      }),
      this.getPlazosFijos(),
    ]);
    const options = [
      ...(accounts ?? []),
      ...(funds ?? []),
      ...terms.map(
        (b): SavingsOption => ({
          id: `plazo-${b.entidad}`,
          name: b.entidad,
          kind: 'term',
          tna: b.tnaClientes,
          minimum: null,
          limit: null,
          note: b.tnaNoClientes > 0 ? null : 'Solo para clientes del banco',
          date: null,
        })
      ),
    ];
    return options.length > 0 ? { version: 2, options } : null;
  }
}
