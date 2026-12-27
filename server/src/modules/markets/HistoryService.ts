import { PriceHistoryRepository } from '../../core/database/repositories/PriceHistoryRepository';
import { getData912History, HistoryRow } from './marketSources';
import { AssetDefinition } from './marketCatalog';
import { adjustSplits } from './splits';

const TTL_MS = 12 * 60 * 60 * 1000;
/** Después de un error se espera antes de volver a pedir el mismo historial. */
const RETRY_MS = 60 * 60 * 1000;
/** data912 admite 120 consultas por minuto; se deja margen para los precios. */
const SPACING_MS = 700;
const KEEP_ROWS = 300;
/** Si la base tarda más, se responde sin esperarla. */
const RESTORE_WAIT_MS = 4000;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/**
 * Historiales diarios de data912. Se completan de a uno, sin demorar la respuesta de precios,
 * y se guardan en la base: al despertar el servidor ya están y solo se actualizan los vencidos.
 */
export class HistoryService {
  private static readonly store = new Map<string, { readonly rows: readonly HistoryRow[]; readonly expiresAt: number }>();
  private static isWarming = false;
  private static restoring: Promise<void> | null = null;

  /** Lee los historiales guardados, una sola vez. Nunca falla. */
  static restore(): Promise<void> {
    this.restoring ??= PriceHistoryRepository.getAll()
      .then((saved) => {
        for (const { key, rows, fetchedAt } of saved) {
          // Lo descargado mientras la base respondía es más nuevo
          if (!this.store.has(key)) this.store.set(key, { rows: adjustSplits(key, rows), expiresAt: fetchedAt + TTL_MS });
        }
      })
      .catch((error: unknown) => {
        console.warn('[HistoryService] base de datos:', error instanceof Error ? error.message : error);
      });
    return Promise.race([this.restoring, sleep(RESTORE_WAIT_MS)]);
  }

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
    await this.restore();
    const cached = this.store.get(key);
    if (cached && cached.expiresAt > Date.now()) return cached.rows;
    try {
      const raw = (await getData912History(asset.history.kind, asset.history.symbol)).slice(-KEEP_ROWS);
      // Una respuesta vacía no borra lo que ya había
      if (raw.length === 0 && cached && cached.rows.length > 0) {
        this.store.set(key, { rows: cached.rows, expiresAt: Date.now() + RETRY_MS });
        return cached.rows;
      }
      // Se guarda sin ajustar: si después se carga un split, vale también para lo guardado.
      // También se guarda que la fuente no lo tiene, para no volver a pedirlo en cada arranque
      void PriceHistoryRepository.save(key, raw).catch(() => undefined);
      const rows = adjustSplits(key, raw);
      this.store.set(key, { rows, expiresAt: Date.now() + TTL_MS });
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
