import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { packRows, unpackRows } from '../../../core/database/repositories/PriceHistoryRepository';
import { ASSET_CATALOG, AssetDefinition } from '../marketCatalog';

const row = (date: string, close: number) => ({ date, close, high: close + 1, low: close - 1 });
const find = (ticker: string): AssetDefinition => {
  const def = ASSET_CATALOG.find((d) => d.ticker === ticker);
  if (!def) throw new Error(ticker);
  return def;
};
const HOUR = 3_600_000;

/** Cada prueba usa un servicio recién iniciado, como cuando Render despierta. */
const wakeUp = async () => {
  vi.resetModules();
  const { PriceHistoryRepository: repository } = await import('../../../core/database/repositories/PriceHistoryRepository');
  const fresh = await import('../marketSources');
  const { HistoryService } = await import('../HistoryService');
  return {
    HistoryService,
    getAll: vi.spyOn(repository, 'getAll'),
    save: vi.spyOn(repository, 'save').mockResolvedValue(),
    download: vi.spyOn(fresh, 'getData912History'),
  };
};

describe('Historiales guardados', () => {
  beforeEach(() => void vi.spyOn(console, 'warn').mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  it('al despertar usa lo guardado sin volver a descargarlo, y con el split ajustado', async () => {
    const s = await wakeUp();
    s.getAll.mockResolvedValue([
      { key: 'stocks/YPFD', rows: [row('2026-07-31', 72_000), row('2026-08-03', 7_100)], fetchedAt: Date.now() - HOUR },
    ]);
    await s.HistoryService.restore();
    expect(s.HistoryService.peek(find('YPFD')).map((r) => r.close)).toEqual([7_200, 7_100]);
    expect(s.HistoryService.pending([find('YPFD'), find('GGAL')])).toBe(1);
    await s.HistoryService.load(find('YPFD'));
    expect(s.download).not.toHaveBeenCalled();
  });

  it('muestra lo vencido mientras lo actualiza, y guarda lo nuevo sin ajustar', async () => {
    const s = await wakeUp();
    s.getAll.mockResolvedValue([{ key: 'stocks/YPFD', rows: [row('2026-08-03', 7_100)], fetchedAt: Date.now() - 20 * HOUR }]);
    const raw = [row('2026-07-31', 72_000), row('2026-08-03', 7_100), row('2026-08-04', 7_000)];
    s.download.mockResolvedValue(raw);
    await s.HistoryService.restore();
    expect(s.HistoryService.peek(find('YPFD'))).toHaveLength(1);
    expect((await s.HistoryService.load(find('YPFD')))[0].close).toBe(7_200);
    expect(s.save).toHaveBeenCalledWith('stocks/YPFD', raw);
  });

  it('recuerda que la fuente no tiene un historial y no lo vuelve a pedir al despertar', async () => {
    const s = await wakeUp();
    s.getAll.mockResolvedValue([]);
    s.download.mockResolvedValue([]);
    await s.HistoryService.load(find('GGAL'));
    expect(s.save).toHaveBeenCalledWith('stocks/GGAL', []);

    const next = await wakeUp();
    next.getAll.mockResolvedValue([{ key: 'stocks/GGAL', rows: [], fetchedAt: Date.now() - HOUR }]);
    await next.HistoryService.restore();
    expect(next.HistoryService.pending([find('GGAL')])).toBe(0);
    await next.HistoryService.load(find('GGAL'));
    expect(next.download).not.toHaveBeenCalled();
  });

  it('una respuesta vacía no borra un historial guardado', async () => {
    const s = await wakeUp();
    s.getAll.mockResolvedValue([{ key: 'stocks/GGAL', rows: [row('2026-12-23', 5600)], fetchedAt: Date.now() - 20 * HOUR }]);
    s.download.mockResolvedValue([]);
    expect(await s.HistoryService.load(find('GGAL'))).toHaveLength(1);
    expect(s.save).not.toHaveBeenCalled();
  });

  it('si la base falla, descarga como siempre', async () => {
    const s = await wakeUp();
    s.getAll.mockRejectedValue(new Error('sin base'));
    s.save.mockRejectedValue(new Error('sin base'));
    s.download.mockResolvedValue([row('2026-12-24', 5605)]);
    expect(await s.HistoryService.load(find('GGAL'))).toHaveLength(1);
  });

  it('empaqueta sin perder datos y descarta lo que esté roto', () => {
    const rows = [row('2026-12-23', 10.5), row('2026-12-24', 11)];
    expect(unpackRows(packRows(rows))).toEqual(rows);
    expect(unpackRows('[["2026-12-24","x",1,1],null]')).toEqual([]);
    expect(unpackRows('{roto')).toEqual([]);
  });
});
