import { LastGood } from '../../core/cache/LastGood';
import { HttpClient } from '../../core/http/HttpClient';
import { NewsTopic, topicsOf } from './newsTopics';
import { parseRss, RssItem } from './rss';

export interface Headline extends RssItem {
  readonly source: string;
  readonly topics: readonly NewsTopic[];
}

export interface NewsFeed {
  readonly version: 2;
  /** Medios que respondieron. */
  readonly sources: readonly string[];
  readonly headlines: readonly Headline[];
}

interface Outlet {
  readonly name: string;
  readonly host: string;
  readonly feeds: readonly string[];
}

/** Canales públicos de cada medio. Se muestra el título tal como lo publicó y se enlaza a la nota: nunca el texto. */
const OUTLETS: readonly Outlet[] = [
  {
    name: 'Ámbito',
    host: 'ambito.com',
    feeds: ['https://www.ambito.com/rss/pages/economia.xml', 'https://www.ambito.com/rss/pages/finanzas.xml'],
  },
  {
    name: 'Infobae',
    host: 'infobae.com',
    feeds: ['https://www.infobae.com/arc/outboundfeeds/rss/category/economia/'],
  },
  {
    name: 'iProfesional',
    host: 'iprofesional.com',
    feeds: ['https://www.iprofesional.com/rss/economia', 'https://www.iprofesional.com/rss/finanzas'],
  },
  {
    name: 'La Nación',
    host: 'lanacion.com.ar',
    feeds: ['https://www.lanacion.com.ar/arc/outboundfeeds/rss/category/economia/?outputType=xml'],
  },
];

const HOUR_MS = 3_600_000;
const MAX_AGE_MS = 72 * HOUR_MS;
const MAX_HEADLINES = 80;
const cache = new LastGood<RssItem[]>(10 * 60 * 1000, 12 * HOUR_MS);

const titleKey = (title: string) => title.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');

/** Ordena por hora, sin repetidos, sin notas viejas ni con fecha futura. */
export const mergeHeadlines = (
  groups: readonly { readonly source: string; readonly items: readonly RssItem[] }[],
  now: number
): Headline[] => {
  const seen = new Set<string>();
  return groups
    .flatMap(({ source, items }) => items.map((i) => ({ ...i, source, topics: topicsOf(i.title) })))
    .filter((h) => {
      const age = now - Date.parse(h.publishedAt);
      return age <= MAX_AGE_MS && age >= -HOUR_MS;
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt))
    .filter((h) => {
      const key = titleKey(h.title);
      if (seen.has(h.link) || seen.has(key)) return false;
      seen.add(h.link).add(key);
      return true;
    })
    .slice(0, MAX_HEADLINES);
};

export class NewsService {
  /** `null` si no respondió ningún medio. */
  static async getFeed(now: number = Date.now()): Promise<NewsFeed | null> {
    const groups = await Promise.all(
      OUTLETS.map(async ({ name, host, feeds }) => {
        const lists = await Promise.all(
          feeds.map((url) =>
            cache.get(url, async () => {
              const xml = await HttpClient.getText(url, {
                headers: { Accept: 'application/rss+xml, application/xml, text/xml' },
              });
              const items = parseRss(xml, host);
              return items.length > 0 ? items : null;
            })
          )
        );
        return { source: name, items: lists.flatMap((l) => l ?? []) };
      })
    );
    const headlines = mergeHeadlines(groups, now);
    if (headlines.length === 0) return null;
    return { version: 2, sources: [...new Set(headlines.map((h) => h.source))].sort((a, b) => a.localeCompare(b, 'es')), headlines };
  }
}
