import { LastGood } from '../../core/cache/LastGood';
import { HttpClient } from '../../core/http/HttpClient';
import { localDay } from '../dolar/dollarHistory';
import { BillVote, Chamber, groupVotes, parseDeputies, parseSenate, VoteRecord } from './votes';

export interface CongressOverview {
  readonly version: 2;
  /** Una por proyecto, de la más nueva a la más vieja. */
  readonly votes: readonly BillVote[];
  /** Cámaras que no respondieron. */
  readonly missing: readonly Chamber[];
}

const BASE = 'https://api.argentinadatos.com/v1';
const MAX_VOTES = 80;
const MIN_VOTES = 10;
// Cada archivo anual pesa varios megas: se guarda solo el resumen
const cache = new LastGood<VoteRecord[]>(6 * 60 * 60 * 1000, 7 * 24 * 60 * 60 * 1000);

const CHAMBERS = [
  { chamber: 'Senado', path: 'senado', parse: parseSenate },
  { chamber: 'Diputados', path: 'diputados', parse: parseDeputies },
] as const;

/** `null` si la cámara no respondió. Un año sin sesiones es una lista vacía. */
const load = ({ path, parse }: (typeof CHAMBERS)[number], year: number) =>
  cache.get(`${path}/${year}`, async () =>
    parse(await HttpClient.get<unknown>(`${BASE}/${path}/actas/${year}`, { timeoutMs: 45_000 }))
  );

export class CongressService {
  /** `null` si no respondió ninguna cámara. */
  static async getOverview(now: Date = new Date()): Promise<CongressOverview | null> {
    const year = Number(localDay(now).slice(0, 4));
    const records: VoteRecord[] = [];
    const missing: Chamber[] = [];
    // De a una: el servidor gratuito tiene poca memoria
    for (const source of CHAMBERS) {
      let rows = await load(source, year);
      // A comienzos de año todavía no hay sesiones
      if (!rows || groupVotes(rows).length < MIN_VOTES) {
        const previous = await load(source, year - 1);
        rows = rows || previous ? [...(rows ?? []), ...(previous ?? [])] : null;
      }
      if (rows) records.push(...rows);
      else missing.push(source.chamber);
    }
    const votes = groupVotes(records);
    return votes.length > 0 ? { version: 2, votes: votes.slice(0, MAX_VOTES), missing } : null;
  }
}
