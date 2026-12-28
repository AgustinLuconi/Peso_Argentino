import { useSyncExternalStore } from 'react';

/** Listas independientes: activos por su código y tipos de dólar. */
export type FavoriteKind = 'assets' | 'dollars';
type Favorites = Readonly<Record<FavoriteKind, readonly string[]>>;

const STORAGE_KEY = 'peso-argentino-favoritos';
const EMPTY: Favorites = { assets: [], dollars: [] };

const strings = (value: unknown): string[] =>
  Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === 'string'))] : [];

/** Lo guardado puede estar roto o ser de otra versión: se rescata lo que sirva. */
export const parseFavorites = (json: string | null): Favorites => {
  try {
    const raw: unknown = JSON.parse(json ?? '');
    if (typeof raw !== 'object' || raw === null) return EMPTY;
    const { assets, dollars } = raw as Record<string, unknown>;
    return { assets: strings(assets), dollars: strings(dollars) };
  } catch {
    return EMPTY;
  }
};

export const toggleIn = (favorites: Favorites, kind: FavoriteKind, id: string): Favorites => ({
  ...favorites,
  [kind]: favorites[kind].includes(id) ? favorites[kind].filter((f) => f !== id) : [...favorites[kind], id],
});

const read = (): Favorites => {
  try {
    return parseFavorites(localStorage.getItem(STORAGE_KEY));
  } catch {
    return EMPTY;
  }
};

let current: Favorites | null = null;
const listeners = new Set<() => void>();
const getSnapshot = (): Favorites => (current ??= read());

const subscribe = (listener: () => void) => {
  // Cambios hechos en otra pestaña
  const handleStorage = (e: StorageEvent) => {
    if (e.key !== STORAGE_KEY) return;
    current = parseFavorites(e.newValue);
    listener();
  };
  listeners.add(listener);
  window.addEventListener('storage', handleStorage);
  return () => {
    listeners.delete(listener);
    window.removeEventListener('storage', handleStorage);
  };
};

const toggle = (kind: FavoriteKind, id: string) => {
  current = toggleIn(getSnapshot(), kind, id);
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Sin almacenamiento (navegación privada) duran hasta cerrar la página
  }
  listeners.forEach((l) => l());
};

export const useFavorites = (kind: FavoriteKind) => {
  const ids = useSyncExternalStore(subscribe, getSnapshot)[kind];
  return { ids, isFavorite: (id: string) => ids.includes(id), toggle: (id: string) => toggle(kind, id) };
};
