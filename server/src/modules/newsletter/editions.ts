import type { NewsletterFrequency } from '../../core/database/repositories/NewsletterRepository';

export interface Edition {
  readonly kind: NewsletterFrequency;
  /** Identifica el envío: cada suscriptor recibe una sola vez la misma clave. */
  readonly key: string;
  /** AAAA-MM-DD, hora argentina. */
  readonly day: string;
  /** Las variaciones se miden contra el último dato hasta esta fecha. `null` en la diaria. */
  readonly since: string | null;
}

const DAY_MS = 86_400_000;
const time = (day: string) => Date.parse(`${day}T12:00:00Z`);
const shift = (day: string, days: number) => new Date(time(day) + days * DAY_MS).toISOString().slice(0, 10);
/** 0 es domingo. */
const weekday = (day: string) => new Date(time(day)).getUTCDay();

export const lastWeekdayOfMonth = (day: string): string => {
  const [year, month] = day.split('-').map(Number);
  const last = new Date(Date.UTC(year, month, 0, 12)).toISOString().slice(0, 10);
  const excess = weekday(last) === 0 ? 2 : weekday(last) === 6 ? 1 : 0;
  return shift(last, -excess);
};

export const buildEdition = (kind: NewsletterFrequency, day: string): Edition => ({
  kind,
  day,
  key: `${kind}:${day}`,
  since: kind === 'daily' ? null : kind === 'weekly' ? shift(day, -7) : shift(`${day.slice(0, 8)}01`, -1),
});

const localClock = (now: Date) => {
  // Argentina no usa horario de verano: siempre UTC−3
  const local = new Date(now.getTime() - 3 * 60 * 60 * 1000).toISOString();
  return { day: local.slice(0, 10), hour: local.slice(11, 16) };
};

export const localDayOf = (now: Date): string => localClock(now).day;

/**
 * Ediciones que ya deberían haber salido. Cada una sigue vigente varias horas,
 * así que si el servidor estaba dormido a la hora justa, sale cuando despierta.
 */
export const dueEditions = (now: Date): Edition[] => {
  const { day, hour } = localClock(now);
  const due: Edition[] = [];
  if (hour >= '23:00') return due;

  const dow = weekday(day);
  if (dow >= 1 && dow <= 5 && hour >= '17:30') due.push(buildEdition('daily', day));
  if ((dow === 6 && hour >= '10:00') || (dow === 0 && hour >= '08:00')) {
    due.push(buildEdition('weekly', dow === 6 ? day : shift(day, -1)));
  }
  const closing = lastWeekdayOfMonth(day);
  if ((day === closing && hour >= '17:30') || (day > closing && hour >= '08:00')) due.push(buildEdition('monthly', closing));
  return due;
};
