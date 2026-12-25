import { describe, it, expect } from 'vitest';
import { SmartCacheAdapter } from '../SmartCacheAdapter';
import { StoragePort } from '../../ports/StoragePort';
import { Money } from '../../domain/Money';

/** Guarda como localStorage: todo pasa por JSON. */
const createJsonStorage = (): StoragePort => {
  const items = new Map<string, string>();
  return {
    getItem: <T>(key: string) => {
      const raw = items.get(key);
      return raw === undefined ? null : (JSON.parse(raw) as T);
    },
    setItem: (key, value) => void items.set(key, JSON.stringify(value)),
    removeItem: (key) => void items.delete(key),
    clear: () => items.clear(),
  };
};

describe('SmartCacheAdapter después de recargar la página', () => {
  it('no devuelve objetos de dominio que perdieron sus métodos', () => {
    const storage = createJsonStorage();
    new SmartCacheAdapter(storage).set('quote', { price: Money.of(1200, 'ARS') });

    expect(new SmartCacheAdapter(storage).get('quote')).toBeNull();
  });

  it('conserva los datos simples', () => {
    const storage = createJsonStorage();
    new SmartCacheAdapter(storage).set('news', { items: [{ title: 'IPC' }] });

    expect(new SmartCacheAdapter(storage).get('news')?.data).toEqual({ items: [{ title: 'IPC' }] });
  });

  it('mantiene los métodos mientras la página sigue abierta', () => {
    const cache = new SmartCacheAdapter(createJsonStorage());
    cache.set('quote', { price: Money.of(1200, 'ARS') });

    expect(cache.get<{ price: Money }>('quote')?.data.price.format()).toContain('1.200');
  });
});
