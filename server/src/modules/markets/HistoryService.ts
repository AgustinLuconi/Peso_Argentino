import { getData912History, HistoryRow } from './marketSources';
import { AssetDefinition } from './marketCatalog';
import { adjustSplits } from './splits';

const TTL_MS = 12 * 60 * 60 * 1000;
/** Después de un error se espera antes de volver a pedir el mismo historial. */
const RETRY_MS = 60 * 60 * 1000;
/** data912 admite 120 consultas por minuto; se deja margen para los precios. */
const SPACING_MS = 700;
const KEEP_ROWS = 300;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Historiales diarios de data912. Se completan de a uno, sin demorar la respuesta de precios. */
export class HistoryService {
  private static readonly store = new Map<string, { readonly rows: readonly HistoryRow[]; readonly expiresAt: number }>();
  private static isWarming = false;

  private static key(asset: AssetDefinition): string | null {
    return asset.history ? `${asset.history.kind}/${asset.history.symbol}` : null;
  }

  static peek(asset: AssetDefinition): readonly HistoryRow[] {
    const key = this.key(asset);
    return (key && this.store.get(key)?.rows) || [];
  }

  static async load(asset: AssetDefinition): Promise<readonly HistoryRow[]> {
    const key = this.key(asset);
    if (!key || !asset.history) return [];
    const cached = this.store.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.rows;
    try {
      const rows = adjustSplits(key, (await getData912History(asset.history.kind, asset.history.symbol)).slice(-KEEP_ROWS));
      this.store.set(key, { rows, expiresAt: Date.now() + (rows.length > 0 ? TTL_MS : RETRY_MS) });
      return rows;
    } catch (error) {
      console.warn(`[HistoryService] ${key}:`, error instanceof Error ? error.message : error);
      const rows = cached?.rows ?? [];
      this.store.set(key, { rows, expiresAt: Date.now() + RETRY_MS });
      return rows;
    }
  }

  /** Cuántos faltan. Sirve para avisar en pantalla que el historial se está completando. */
  static pending(assets: readonly AssetDefinition[]): number {
    return assets.filter((a) => {
      const key = this.key(a);
      return key !== null && !this.store.has(key);
    }).length;
  }

  static async warm(assets: readonly AssetDefinition[]): Promise<void> {
    if (this.isWarming) return;
    this.isWarming = true;
    try {
      for (const asset of assets) {
        const key = this.key(asset);
        if (!key || (this.store.get(key)?.expiresAt ?? 0) > Date.now()) continue;
        await this.load(asset);
        await sleep(SPACING_MS);
      }
    } finally {
      this.isWarming = false;
    }
  }
}
