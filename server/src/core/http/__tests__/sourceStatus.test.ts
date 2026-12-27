import { describe, expect, it } from 'vitest';
import { getSourceStatuses, recordCall } from '../sourceStatus';

const find = (id: string) => getSourceStatuses().find((s) => s.id === id);

describe('Estado de las fuentes', () => {
  it('no inventa un estado para lo que todavía no se consultó', () => {
    expect(find('bcra')).toEqual({ id: 'bcra', lastOkAt: null, lastFailureAt: null, responseMs: null });
  });

  it('guarda la última respuesta, el último error y la mediana', () => {
    recordCall('https://api.argentinadatos.com/v1/x', true, 100, 1_000);
    recordCall('https://api.argentinadatos.com/v1/y', true, 300, 2_000);
    recordCall('https://api.argentinadatos.com/v1/z', true, 5_000, 3_000);
    recordCall('https://api.argentinadatos.com/v1/z', false, 9_000, 4_000);
    expect(find('argentinadatos')).toEqual({
      id: 'argentinadatos',
      lastOkAt: new Date(3_000).toISOString(),
      lastFailureAt: new Date(4_000).toISOString(),
      responseMs: 300,
    });
  });

  it('ignora dominios que no son fuentes', () => {
    recordCall('https://dolarapi.com.otro.net/', true, 1);
    expect(find('dolarapi')?.lastOkAt).toBeNull();
  });
});
