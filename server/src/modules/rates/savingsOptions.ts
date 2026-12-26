import type { BankRateDto } from './RatesService';

export type SavingsKind = 'account' | 'fund' | 'term';

export interface SavingsOption {
  readonly id: string;
  readonly name: string;
  /** Cuenta remunerada, fondo común de una billetera o plazo fijo a 30 días. */
  readonly kind: SavingsKind;
  /** Tasa nominal anual, en porcentaje. */
  readonly tna: number;
  /** Monto desde el que se aplica esta tasa. Si existe, la tasa vale solo entre el mínimo y el tope. */
  readonly minimum: number | null;
  /** Monto máximo que genera intereses. */
  readonly limit: number | null;
  readonly note: string | null;
  /** AAAA-MM-DD del dato, si la fuente lo informa. */
  readonly date: string | null;
}

const isRecord = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null;
const positive = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) && v > 0 ? v : null);
const DAY_MS = 86_400_000;
/** Una tasa que nadie actualizó en dos semanas puede no estar vigente. */
const MAX_AGE_DAYS = 14;
const isFresh = (date: string, now: Date) => now.getTime() - Date.parse(date) <= (MAX_AGE_DAYS + 1) * DAY_MS;
const round = (n: number) => Number(n.toFixed(2));

const WORDS: Readonly<Record<string, string>> = {
  UALA: 'Ualá',
  BNA: 'Banco Nación',
  BICA: 'Banco Bica',
  SUPERVIELLE: 'Banco Supervielle',
  IOL: 'IOL',
  CMF: 'CMF',
  BBVA: 'BBVA',
  VOII: 'Voii',
  DE: 'de',
  DEL: 'del',
  LA: 'la',
  Y: 'y',
};
/** Convierte las mayúsculas de la fuente en un nombre legible. */
const titleCase = (text: string): string =>
  text
    .split(/\s+/)
    .map((word) => WORDS[word] ?? word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');

const accountName = (raw: string): string => {
  const jar = raw.match(/^NARANJA X FRASCOS (\d+)(?:-(\d+))?$/);
  if (jar) return `Naranja X, frasco ${jar[2] ? `de ${jar[1]} a ${jar[2]}` : `de ${jar[1]}`} días`;
  if (raw.startsWith('BICA')) return 'Banco Bica, Cuenta Positiva';
  return raw === raw.toUpperCase() ? titleCase(raw) : raw;
};

const BANK_NAMES: Readonly<Record<string, string>> = {
  'BANCO DE LA NACION ARGENTINA': 'Banco Nación',
  'BANCO DE GALICIA Y BUENOS AIRES S.A.': 'Banco Galicia',
  'BANCO BBVA ARGENTINA S.A.': 'BBVA',
  'BANCO SANTANDER ARGENTINA S.A.': 'Banco Santander',
  'BANCO DE LA PROVINCIA DE BUENOS AIRES': 'Banco Provincia',
  'INDUSTRIAL AND COMMERCIAL BANK OF CHINA (ARGENTINA) S.A.U.': 'ICBC',
  'BANCO DE LA CIUDAD DE BUENOS AIRES': 'Banco Ciudad',
  'BANCO DE LA PROVINCIA DE CORDOBA S.A.': 'Bancor (Córdoba)',
  'BANCO PROVINCIA DE TIERRA DEL FUEGO': 'Banco de Tierra del Fuego',
  'CRÉDITO REGIONAL COMPAÑÍA FINANCIERA S.A.U.': 'Crédito Regional',
  'REBA COMPAÑIA FINANCIERA S.A.': 'Reba',
  'BIBANK S.A.': 'Bibank',
  'BANCO BICA S.A.': 'Banco Bica',
  UALA: 'Ualá',
};

export const bankName = (raw: string): string => {
  const known = BANK_NAMES[raw];
  if (known) return known;
  const short = raw.replace(/\s+(S\.A\.U?\.?|SOCIEDAD ANONIMA|COOPERATIVO LIMITADO)$/i, '');
  return short === short.toUpperCase() ? titleCase(short) : short;
};

export const parseBanks = (raw: unknown): BankRateDto[] =>
  !Array.isArray(raw)
    ? []
    : raw.flatMap((row: unknown) => {
        if (!isRecord(row) || typeof row.entidad !== 'string') return [];
        const clients = positive(row.tnaClientes);
        const others = positive(row.tnaNoClientes);
        const best = clients ?? others;
        return best ? [{ entidad: row.entidad, tnaClientes: round(best * 100), tnaNoClientes: round((others ?? 0) * 100) }] : [];
      });

/** Las cuentas por tramos lo aclaran en el texto: "de $750.001 hasta $2.250.000". */
const parseMinimum = (condition: string): number | null => {
  const match = condition.match(/^(?:de|desde) \$ ?([\d.]+)/i);
  return match ? Number(match[1].replaceAll('.', '')) : null;
};

export const parseAccounts = (raw: unknown, now: Date): SavingsOption[] =>
  !Array.isArray(raw)
    ? []
    : raw.flatMap((row: unknown): SavingsOption[] => {
        if (!isRecord(row) || typeof row.fondo !== 'string' || typeof row.fecha !== 'string') return [];
        const tna = positive(row.tna);
        if (!tna || !isFresh(row.fecha, now)) return [];
        const condition = typeof row.condicionesCorto === 'string' ? row.condicionesCorto.trim() : '';
        return [
          {
            id: `cuenta-${row.fondo}`,
            name: accountName(row.fondo),
            kind: 'account',
            tna: round(tna * 100),
            minimum: parseMinimum(condition),
            limit: positive(row.tope),
            note: condition ? condition.charAt(0).toUpperCase() + condition.slice(1) : null,
            date: row.fecha.slice(0, 10),
          },
        ];
      });

/** Fondo de dinero que usa cada billetera para la plata que queda en la cuenta. */
const WALLET_FUNDS = [
  ['Mercado Pago', 'Mercado Fondo - Clase A'],
  ['Personal Pay', 'Delta Pesos - Clase X'],
  ['Prex', 'Allaria Ahorro - Clase E'],
  ['Claro Pay', 'SBS Ahorro Pesos - Clase A'],
  ['Lemon', 'Vinci Compass Liquidez - Clase F'],
  ['Ualá, fondo común', 'Ualintec Ahorro Pesos - Clase A'],
] as const;

const normalize = (name: string) => name.toLowerCase().replace(/[^a-z0-9ñáéíóú]/g, '');

const indexFunds = (raw: unknown): Map<string, { date: string; value: number }> => {
  const funds = new Map<string, { date: string; value: number }>();
  if (!Array.isArray(raw)) return funds;
  for (const row of raw) {
    if (!isRecord(row) || typeof row.fondo !== 'string' || typeof row.fecha !== 'string') continue;
    const value = positive(row.vcp);
    if (value) funds.set(normalize(row.fondo), { date: row.fecha.slice(0, 10), value });
  }
  return funds;
};

/** Tasa anual que resulta de cuánto subió la cuotaparte entre los dos últimos valores publicados. */
export const buildFunds = (last: unknown, previous: unknown, now: Date): SavingsOption[] => {
  const latest = indexFunds(last);
  const before = indexFunds(previous);
  return WALLET_FUNDS.flatMap(([wallet, fund]): SavingsOption[] => {
    const a = before.get(normalize(fund));
    const b = latest.get(normalize(fund));
    if (!a || !b || !isFresh(b.date, now)) return [];
    const days = Math.round((Date.parse(b.date) - Date.parse(a.date)) / DAY_MS);
    if (days < 1 || days > 7) return [];
    const tna = ((b.value / a.value - 1) / days) * 365 * 100;
    if (tna <= 0 || tna > 200) return [];
    return [
      {
        id: `fondo-${wallet}`,
        name: wallet,
        kind: 'fund',
        tna: round(tna),
        minimum: null,
        limit: null,
        note: `${fund}. Rinde distinto cada día`,
        date: b.date,
      },
    ];
  });
};
