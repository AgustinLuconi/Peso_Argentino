/** Fuentes que consulta el servidor, por dominio. */
const SOURCES = [
  { id: 'dolarapi', host: 'dolarapi.com' },
  { id: 'argentinadatos', host: 'argentinadatos.com' },
  { id: 'bcra', host: 'bcra.gob.ar' },
  { id: 'datosgob', host: 'datos.gob.ar' },
  { id: 'argly', host: 'argly.com.ar' },
  { id: 'data912', host: 'data912.com' },
  { id: 'yahoo', host: 'finance.yahoo.com' },
  { id: 'ambito', host: 'ambito.com' },
  { id: 'infobae', host: 'infobae.com' },
  { id: 'iprofesional', host: 'iprofesional.com' },
  { id: 'lanacion', host: 'lanacion.com.ar' },
] as const;

export type SourceId = (typeof SOURCES)[number]['id'];

export interface SourceStatus {
  readonly id: SourceId;
  /** ISO 8601. `null` si no respondió desde que arrancó el servidor. */
  readonly lastOkAt: string | null;
  readonly lastFailureAt: string | null;
  /** Mediana de las últimas respuestas, en milisegundos. */
  readonly responseMs: number | null;
}

interface Log {
  okAt: number | null;
  failedAt: number | null;
  readonly times: number[];
}

const SAMPLES = 15;
const logs = new Map<SourceId, Log>();

export const recordCall = (url: string, ok: boolean, ms: number, now: number = Date.now()): void => {
  const { hostname } = new URL(url);
  const source = SOURCES.find(({ host }) => hostname === host || hostname.endsWith(`.${host}`));
  if (!source) return;
  const log = logs.get(source.id) ?? { okAt: null, failedAt: null, times: [] };
  logs.set(source.id, log);
  if (!ok) {
    log.failedAt = now;
    return;
  }
  log.okAt = now;
  log.times.push(ms);
  if (log.times.length > SAMPLES) log.times.shift();
};

const iso = (time: number | null) => (time === null ? null : new Date(time).toISOString());

export const getSourceStatuses = (): SourceStatus[] =>
  SOURCES.map(({ id }) => {
    const log = logs.get(id);
    const sorted = [...(log?.times ?? [])].sort((a, b) => a - b);
    return {
      id,
      lastOkAt: iso(log?.okAt ?? null),
      lastFailureAt: iso(log?.failedAt ?? null),
      responseMs: sorted.length > 0 ? Math.round(sorted[Math.floor(sorted.length / 2)]) : null,
    };
  });
