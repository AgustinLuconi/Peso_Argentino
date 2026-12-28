export const SOURCES = [
  { id: 'dolarapi', name: 'DolarApi', provides: 'Cotizaciones del dólar y otras monedas', url: 'https://dolarapi.com' },
  {
    id: 'argentinadatos',
    name: 'ArgentinaDatos',
    provides: 'Riesgo país, historia del dólar, plazos fijos, billeteras, Lecaps y votaciones del Congreso',
    url: 'https://argentinadatos.com',
  },
  { id: 'bcra', name: 'Banco Central', provides: 'Reservas, base monetaria, tasas, UVA e inflación', url: 'https://www.bcra.gob.ar' },
  { id: 'datosgob', name: 'Datos Argentina', provides: 'Exportaciones, importaciones y saldo comercial del INDEC', url: 'https://datos.gob.ar' },
  { id: 'argly', name: 'Argly', provides: 'Inflación mensual y próxima fecha del INDEC', url: 'https://argly.com.ar' },
  { id: 'data912', name: 'data912', provides: 'Acciones, CEDEARs y bonos, con demora', url: 'https://data912.com' },
  { id: 'yahoo', name: 'Yahoo Finance', provides: 'Índices, materias primas, cripto y Wall Street', url: 'https://finance.yahoo.com' },
  { id: 'ambito', name: 'Ámbito', provides: 'Titulares', url: 'https://www.ambito.com' },
  { id: 'infobae', name: 'Infobae', provides: 'Titulares', url: 'https://www.infobae.com' },
  { id: 'iprofesional', name: 'iProfesional', provides: 'Titulares', url: 'https://www.iprofesional.com' },
  { id: 'lanacion', name: 'La Nación', provides: 'Titulares', url: 'https://www.lanacion.com.ar' },
] as const;

export interface SourceStatus {
  readonly id: string;
  /** ISO 8601. `null` si no respondió desde que arrancó el servidor. */
  readonly lastOkAt: string | null;
  readonly lastFailureAt: string | null;
  readonly responseMs: number | null;
}

export interface SourcesReport {
  /** Desde cuándo mide el servidor, ISO 8601. */
  readonly since: string;
  readonly sources: readonly SourceStatus[];
}

export type Health = 'ok' | 'failing' | 'unknown';

/** Manda lo último que pasó: una falla posterior a la última respuesta. */
export const healthOf = (s: SourceStatus | undefined): Health => {
  if (!s || (!s.lastOkAt && !s.lastFailureAt)) return 'unknown';
  return !s.lastOkAt || (s.lastFailureAt !== null && s.lastFailureAt > s.lastOkAt) ? 'failing' : 'ok';
};

export const timeAgo = (iso: string, now: number = Date.now()): string => {
  const minutes = Math.floor((now - Date.parse(iso)) / 60_000);
  if (minutes < 1) return 'hace menos de un minuto';
  if (minutes < 60) return `hace ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `hace ${hours} h`;
  const days = Math.floor(hours / 24);
  return `hace ${days} ${days === 1 ? 'día' : 'días'}`;
};
