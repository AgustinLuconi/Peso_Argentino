export const TOPICS = [
  { id: 'dolar', label: 'Dólar y Banco Central' },
  { id: 'bonos', label: 'Deuda, bonos y tasas' },
  { id: 'precios', label: 'Precios e ingresos' },
  { id: 'empresas', label: 'Empresas y mercado' },
  { id: 'energia', label: 'Energía y campo' },
  { id: 'politica', label: 'Política' },
  { id: 'mundo', label: 'Mundo' },
] as const;

export type TopicId = (typeof TOPICS)[number]['id'];

export interface Headline {
  readonly title: string;
  readonly link: string;
  /** ISO 8601 */
  readonly publishedAt: string;
  readonly source: string;
  readonly topics: readonly TopicId[];
}

export interface NewsFeed {
  readonly sources: readonly string[];
  readonly headlines: readonly Headline[];
}

const ZONE = 'America/Argentina/Buenos_Aires';
const DAY_KEY = new Intl.DateTimeFormat('en-CA', { timeZone: ZONE });
const DAY_LABEL = new Intl.DateTimeFormat('es-AR', { timeZone: ZONE, weekday: 'long', day: 'numeric', month: 'long' });
const TIME = new Intl.DateTimeFormat('es-AR', { timeZone: ZONE, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });

const SHORT_DAY = new Intl.DateTimeFormat('es-AR', { timeZone: ZONE, day: 'numeric', month: 'numeric' });

export const timeOf = (h: Headline): string => TIME.format(new Date(h.publishedAt));

/** La hora si es de hoy; si no, el día. Para listas que no están agrupadas por fecha. */
export const timeOrDayOf = (h: Headline, now: Date = new Date()): string => {
  const date = new Date(h.publishedAt);
  return DAY_KEY.format(date) === DAY_KEY.format(now) ? TIME.format(date) : SHORT_DAY.format(date);
};

export interface NewsDay {
  readonly key: string;
  /** "Hoy", "Ayer" o vacío. */
  readonly name: string;
  readonly date: string;
  readonly headlines: readonly Headline[];
}

/** Agrupa por día argentino. La lista ya viene de la más nueva a la más vieja. */
export const groupByDay = (headlines: readonly Headline[], now: Date = new Date()): NewsDay[] => {
  const today = DAY_KEY.format(now);
  const yesterday = DAY_KEY.format(new Date(now.getTime() - 86_400_000));
  const days = new Map<string, Headline[]>();
  for (const h of headlines) {
    const key = DAY_KEY.format(new Date(h.publishedAt));
    days.set(key, [...(days.get(key) ?? []), h]);
  }
  return [...days].map(([key, list]) => ({
    key,
    name: key === today ? 'Hoy' : key === yesterday ? 'Ayer' : '',
    date: DAY_LABEL.format(new Date(list[0].publishedAt)).replace(',', ''),
    headlines: list,
  }));
};
