import React, { useEffect, useState } from 'react';
import { ExternalLink } from 'lucide-react';
import { Card } from '@core/ui/components/Card';
import { PageHeader } from '@core/ui/components/PageHeader';
import { Headline, timeOrDayOf } from '@features/news-intelligence/domain/Headline';
import { getNews } from '@features/news-intelligence/infrastructure/NewsRepository';
import { HeadlineRow } from '@features/news-intelligence/presentation/HeadlineRow';
import { NORMS } from '../domain/officialRecords';
import { CongressVotes } from './CongressVotes';
import { RigiCard } from './RigiCard';

const MAX_HEADLINES = 5;

export const PoliticalAnalysisView: React.FC<{ activeSubItem?: string | null }> = ({ activeSubItem }) => {
  const [headlines, setHeadlines] = useState<readonly Headline[]>([]);

  useEffect(() => {
    if (activeSubItem) document.getElementById(`${activeSubItem}-section`)?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSubItem]);

  useEffect(() => {
    // Es un complemento: si los medios no responden, la sección no aparece
    getNews().then(
      (feed) => setHeadlines(feed.headlines.filter((h) => h.topics.includes('politica')).slice(0, MAX_HEADLINES)),
      () => setHeadlines([])
    );
  }, []);

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Política y leyes"
        subtitle="Qué vota el Congreso, cuánto se invierte con el RIGI y las normas que cambiaron la economía."
      />

      <div id="votes-section">
        <CongressVotes />
      </div>

      <div className="grid gap-6 lg:grid-cols-2 items-start">
        <div id="rigi-section">
          <RigiCard />
        </div>
        <Card id="laws-section">
          <h2>Normas clave</h2>
          <ul className="mt-3">
            {NORMS.map((n) => (
              <li key={n.id} className="py-4 border-t border-line last:pb-0">
                <a
                  href={n.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 font-medium text-ink hover:text-brand"
                >
                  {n.name}
                  <ExternalLink size={14} aria-label="(texto oficial)" className="text-muted" />
                </a>
                <p className="text-[13px] text-muted">
                  {n.id}, {n.date.toLowerCase()}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-muted">{n.summary}</p>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {headlines.length > 0 && (
        <section>
          <h2 className="pb-2 border-b-2 border-ink">Últimos titulares de política</h2>
          <ul>
            {headlines.map((h) => (
              <HeadlineRow key={h.link} headline={h} when={timeOrDayOf(h)} />
            ))}
          </ul>
        </section>
      )}
    </div>
  );
};
