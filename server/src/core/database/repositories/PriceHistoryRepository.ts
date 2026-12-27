import type { HistoryRow } from '../../../modules/markets/marketSources';
import { DatabaseConnection } from '../DatabaseConnection';

export interface StoredHistory {
  readonly key: string;
  readonly rows: readonly HistoryRow[];
  /** Cuándo se descargó, en milisegundos. */
  readonly fetchedAt: number;
}

/** Cada rueda ocupa menos como lista que con los nombres repetidos. */
type PackedRow = readonly [date: string, close: number, high: number, low: number];

export const packRows = (rows: readonly HistoryRow[]): string =>
  JSON.stringify(rows.map((r): PackedRow => [r.date, r.close, r.high, r.low]));

/** Descarta lo que no tenga la forma esperada: un dato roto no puede llegar a la pantalla. */
export const unpackRows = (json: string): HistoryRow[] => {
  try {
    const raw: unknown = JSON.parse(json);
    if (!Array.isArray(raw)) return [];
    return raw.flatMap((row: unknown) => {
      if (!Array.isArray(row)) return [];
      const [date, close, high, low] = row as unknown[];
      return typeof date === 'string' && typeof close === 'number' && typeof high === 'number' && typeof low === 'number'
        ? [{ date, close, high, low }]
        : [];
    });
  } catch {
    return [];
  }
};

/** Historiales tal como los da la fuente, sin ajustar. Sobreviven a que Render duerma el servidor. */
export class PriceHistoryRepository {
  static async getAll(): Promise<readonly StoredHistory[]> {
    const records = await DatabaseConnection.query<{ key: string; rows: string; fetched: number }>(
      `SELECT history_key AS "key", rows_json AS "rows", (EXTRACT(EPOCH FROM fetched_at) * 1000)::float AS "fetched"
       FROM price_history`
    );
    return records.map((r) => ({ key: r.key, rows: unpackRows(r.rows), fetchedAt: Number(r.fetched) }));
  }

  static async save(key: string, rows: readonly HistoryRow[]): Promise<void> {
    await DatabaseConnection.execute(
      `INSERT INTO price_history (history_key, rows_json, fetched_at) VALUES ($1, $2, NOW())
       ON CONFLICT (history_key) DO UPDATE SET rows_json = EXCLUDED.rows_json, fetched_at = EXCLUDED.fetched_at`,
      [key, packRows(rows)]
    );
  }
}
