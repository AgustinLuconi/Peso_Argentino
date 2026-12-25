import React, { useEffect, useState } from 'react';
import { Loader } from '@core/ui/components/Loader';
import { NewsCard } from './NewsCard';
import { ExecutiveBriefCard } from './ExecutiveBriefCard';
import { GetImpactNewsUseCase } from '../application/GetImpactNewsUseCase';
import { BackendNewsRepository } from '../infrastructure/BackendNewsRepository';
import { NewsIntelligenceDto } from '../application/NewsRepositoryPort';
import { PageHeader } from '@core/ui/components/PageHeader';

export const NewsIntelligenceView: React.FC<{
  activeSubItem?: string | null;
}> = ({ activeSubItem }) => {
  const [data, setData] = useState<NewsIntelligenceDto | null>(null);
  const [filterRegion, setFilterRegion] = useState<string>('all');
  const [filterImpact, setFilterImpact] = useState<string>('all');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeSubItem) {
      if (activeSubItem === 'brief') {
        document.getElementById('news-brief-section')?.scrollIntoView({ behavior: 'smooth' });
      } else if (activeSubItem === 'critical') {
        setFilterImpact('critico');
        document.getElementById('news-critical-section')?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [activeSubItem]);

  const repo = new BackendNewsRepository();
  const useCase = new GetImpactNewsUseCase(repo);

  const fetchNews = async () => {
    if (!data) {
      setLoading(true);
    }

    try {
      const result = await useCase.execute();
      if (result) {
        setData(result);
      }
    } catch (err) {
      console.error('[NewsIntelligenceView] Error fetching news data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchNews();
  }, []);

  if (loading || !data) {
    return (
      <Loader label="Sintetizando edición diaria de noticias locales y globales" />
    );
  }

  const allNewsCombined = data.breakingNews ? [data.breakingNews, ...data.newsList] : data.newsList;

  const filteredNews = allNewsCombined.filter((item) => {
    const matchesImpact = filterImpact === 'all' || item.impactLevel === filterImpact;
    let matchesRegion = true;
    if (filterRegion === 'nacional') {
      matchesRegion = item.scope === 'nacional';
    } else if (filterRegion === 'usa') {
      matchesRegion = item.region?.includes('Estados Unidos') || item.source.includes('Fed') || item.source.includes('WSJ');
    } else if (filterRegion === 'global') {
      matchesRegion = item.scope === 'internacional' && !item.region?.includes('Estados Unidos');
    }
    return matchesImpact && matchesRegion;
  });

  const countNacionales = allNewsCombined.filter((n) => n.scope === 'nacional').length;
  const countUSA = allNewsCombined.filter((n) => n.region?.includes('Estados Unidos') || n.source.includes('Fed') || n.source.includes('WSJ')).length;
  const countGlobal = allNewsCombined.filter((n) => n.scope === 'internacional' && !n.region?.includes('Estados Unidos')).length;

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Header Banner */}
      <PageHeader
        title="Noticias que mueven el mercado"
        subtitle="Qué pasó hoy en la Argentina y en el mundo, y a qué activos afecta."
      />

      {/* Executive AI Briefing */}
      <div id="news-brief-section">
        <ExecutiveBriefCard topAssets={data.topAffectedAssets} />
      </div>

      {/* News Feed with Scope e Impact Filters */}
      <div id="news-critical-section" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 bg-card p-3.5 rounded-2xl border border-line">
          {/* Scope Selector Tabs */}
          <div className="flex items-center gap-1.5 flex-wrap">
            {[
              { id: 'all', label: `Todas (${allNewsCombined.length})` },
              { id: 'nacional', label: `Locales / BCRA (${countNacionales})` },
              { id: 'usa', label: `Estados Unidos y Fed (${countUSA})` },
              { id: 'global', label: `Global y Commodities (${countGlobal})` },
            ].map((s) => (
              <button
                key={s.id}
                onClick={() => setFilterRegion(s.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-xl transition-all duration-200 ${
                  filterRegion === s.id
                    ? 'bg-brand text-on-brand font-semibold'
                    : 'bg-sunken text-ink hover:bg-sunken border border-line'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {/* Impact Filter Pills */}
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="label text-[11px] mr-1 text-muted">Impacto:</span>
            {[
              { id: 'all', label: 'Todos' },
              { id: 'critico', label: 'Crítico' },
              { id: 'alto', label: 'Alto' },
              { id: 'moderado', label: 'Moderado' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterImpact(f.id)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-full transition-all duration-200 ${
                  filterImpact === f.id
                    ? 'bg-brand text-on-brand'
                    : 'bg-sunken text-ink hover:bg-sunken border border-line'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* News Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredNews.map((item) => (
            <NewsCard key={item.id} news={item} />
          ))}
        </div>

      </div>
    </div>
  );
};
