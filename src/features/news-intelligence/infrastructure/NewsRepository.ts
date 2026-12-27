import { API_CONFIG } from '@core/config/api.config';
import { CACHE_TTL, smartCache } from '@core/infrastructure/SmartCacheAdapter';
import { NewsFeed } from '../domain/Headline';

const TIMEOUT_MS = 90_000;

/** Falla con un error si no hay titulares reales. */
export const getNews = (): Promise<NewsFeed> =>
  smartCache.getOrFetch<NewsFeed>(
    'news_feed_v2',
    async () => {
      const res = await fetch(API_CONFIG.getEndpoint('/api/v1/news/feed'), { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const { data }: { data?: NewsFeed & { version?: number } } = await res.json();
      if (data?.version !== 2) throw new Error('Respuesta de una versión anterior');
      return data;
    },
    CACHE_TTL.NEWS_INTELLIGENCE
  );
