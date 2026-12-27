import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { clsx } from 'clsx';
import { Button } from '@core/ui/components/Button';
import { LoadError } from '@core/ui/components/LoadError';
import { Loader } from '@core/ui/components/Loader';
import { PageHeader } from '@core/ui/components/PageHeader';
import { groupByDay, NewsFeed, timeOf, TopicId, TOPICS } from '../domain/Headline';
import { getNews } from '../infrastructure/NewsRepository';
import { HeadlineRow } from './HeadlineRow';

const PAGE = 20;

/** "Ámbito, Infobae y La Nación", o "Ámbito e Infobae". */
const joinNames = (names: readonly string[]): string => {
  const last = names[names.length - 1];
  if (names.length < 2) return last ?? '';
  return `${names.slice(0, -1).join(', ')} ${/^i/i.test(last) ? 'e' : 'y'} ${last}`;
};

export const NewsIntelligenceView: React.FC = () => {
  const [feed, setFeed] = useState<NewsFeed | null>(null);
  const [failed, setFailed] = useState(false);
  const [topic, setTopic] = useState<TopicId | null>(null);
  const [visible, setVisible] = useState(PAGE);

  const load = useCallback(() => {
    setFailed(false);
    getNews().then(setFeed, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const topics = useMemo(() => {
    const headlines = feed?.headlines ?? [];
    return [
      { id: null, label: 'Todos', count: headlines.length },
      ...TOPICS.map((t) => ({ ...t, count: headlines.filter((h) => h.topics.includes(t.id)).length })),
    ].filter((t) => t.count > 0);
  }, [feed]);

  if (failed) {
    return (
      <LoadError
        title="No pudimos traer las noticias"
        detail="Ninguno de los medios respondió. Probá de nuevo en unos minutos."
        onRetry={load}
      />
    );
  }
  if (!feed) return <Loader label="Buscando los últimos titulares" />;

  const filtered = topic ? feed.headlines.filter((h) => h.topics.includes(topic)) : feed.headlines;
  const days = groupByDay(filtered.slice(0, visible));

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Noticias"
        subtitle={`Lo último de economía en ${joinNames(feed.sources)}. Cada titular abre la nota en el medio que la publicó.`}
      />

      <div className="lg:grid lg:grid-cols-[13rem_1fr] lg:gap-10">
        <div
          role="group"
          aria-label="Filtrar por tema"
          className="-mx-4 px-4 mb-5 flex gap-2 overflow-x-auto no-scrollbar lg:mx-0 lg:px-0 lg:mb-0 lg:flex-col lg:gap-0.5 lg:sticky lg:top-24 lg:self-start"
        >
          {topics.map((t) => (
            <button
              key={t.id ?? 'todos'}
              type="button"
              aria-pressed={t.id === topic}
              onClick={() => {
                setTopic(t.id);
                setVisible(PAGE);
              }}
              className={clsx(
                'flex shrink-0 items-center justify-between gap-2 h-9 px-3 rounded-lg border text-[13px] font-medium whitespace-nowrap lg:border-transparent',
                t.id === topic ? 'bg-brand border-brand text-on-brand' : 'border-line text-muted hover:text-ink hover:bg-sunken'
              )}
            >
              {t.label}
              <span className="num">{t.count}</span>
            </button>
          ))}
        </div>

        <div className="min-w-0 space-y-8">
          {days.map((day) => (
            <section key={day.key} aria-label={day.name || day.date}>
              <h2 className="pb-2 border-b-2 border-ink first-letter:uppercase">
                {day.name || day.date}
                {day.name && <span className="ml-2 text-sm font-normal text-muted">{day.date}</span>}
              </h2>
              <ul>
                {day.headlines.map((h) => (
                  <HeadlineRow key={h.link} headline={h} when={timeOf(h)} />
                ))}
              </ul>
            </section>
          ))}
          {filtered.length > visible && (
            <Button variant="outline" onClick={() => setVisible((n) => n + PAGE)}>
              Ver más titulares
            </Button>
          )}
        </div>
      </div>
    </div>
  );
};
