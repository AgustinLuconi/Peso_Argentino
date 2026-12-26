import React, { useEffect, useState } from 'react';
import { ArrowRightLeft, FileDown } from 'lucide-react';
import { useApp } from '@app/providers/AppContext';
import { AnimatedNumber } from '@core/ui/components/AnimatedNumber';
import { Badge, BadgeVariant } from '@core/ui/components/Badge';
import { Button } from '@core/ui/components/Button';
import { Loader } from '@core/ui/components/Loader';
import { LoadError } from '@core/ui/components/LoadError';
import { PageHeader } from '@core/ui/components/PageHeader';
import { DashboardMetricsDto } from '../application/DashboardRepositoryPort';
import { DolarApiQuoteRepository } from '../infrastructure/DolarApiQuoteRepository';
import { DollarLadder } from './DollarLadder';
import { MacroPanel } from './MacroPanel';
import { BreachHistoryChart } from './BreachHistoryChart';
import { ExecutiveSummaryCard } from './ExecutiveSummaryCard';

const REFRESH_EVERY_MS = 30_000;
const repository = new DolarApiQuoteRepository();

const SECTION_IDS: Readonly<Record<string, string>> = {
  quotes: 'quotes-section',
  macro: 'macro-section',
  breach: 'breach-section',
};

const getBreachState = (gap: number): { label: string; variant: BadgeVariant } => {
  if (gap < 20) return { label: 'Brecha comprimida', variant: 'up' };
  if (gap <= 45) return { label: 'Brecha moderada', variant: 'warn' };
  return { label: 'Tensión cambiaria', variant: 'down' };
};

const oneDecimal = (n: number) => n.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });

export const DashboardView: React.FC<{ activeSubItem?: string | null }> = ({ activeSubItem }) => {
  const { navigateTo } = useApp();
  const [data, setData] = useState<DashboardMetricsDto | null>(null);
  const [updatedAt, setUpdatedAt] = useState('');
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const result = await repository.getDashboardMetrics();
        if (!alive) return;
        setData(result);
        setHasFailed(false);
        setUpdatedAt(new Date().toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit' }));
      } catch (err) {
        console.warn('[DashboardView]', err);
        if (alive) setHasFailed(true);
      }
    };
    load();
    const id = setInterval(load, REFRESH_EVERY_MS);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [attempt]);

  const isReady = data !== null;
  useEffect(() => {
    if (isReady && activeSubItem) document.getElementById(SECTION_IDS[activeSubItem])?.scrollIntoView();
  }, [activeSubItem, isReady]);

  if (!data) {
    return hasFailed ? (
      <LoadError
        title="No pudimos traer el dólar"
        detail="Ni el servidor ni DolarApi respondieron. Revisá tu conexión y probá de nuevo."
        onRetry={() => {
          setHasFailed(false);
          setAttempt((n) => n + 1);
        }}
      />
    ) : (
      <Loader label="Buscando las cotizaciones" />
    );
  }

  const official = data.quotes.find((q) => q.type === 'oficial' || q.type === 'mayorista')?.sellPrice;
  const ccl = data.quotes.find((q) => q.type === 'ccl')?.sellPrice;
  const gap = official && ccl ? (ccl.amount / official.amount - 1) * 100 : null;
  const state = gap !== null ? getBreachState(gap) : null;

  return (
    <div className="space-y-6 sm:space-y-8 animate-page-enter">
      <PageHeader
        title={
          gap !== null ? (
            <>
              La brecha está en <AnimatedNumber value={gap} format={(n) => `${oneDecimal(n)}%`} />
            </>
          ) : (
            'Dólar hoy'
          )
        }
        subtitle={
          <span className="flex flex-wrap items-center gap-x-3 gap-y-2">
            {state && <Badge variant={state.variant}>{state.label}</Badge>}
            {official && ccl && (
              <span className="num">
                El contado con liqui vale {ccl.format()} y el oficial, {official.format()}.
              </span>
            )}
            {updatedAt && <span className="num text-[13px] text-faint">Actualizado a las {updatedAt}</span>}
          </span>
        }
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              icon={<ArrowRightLeft size={15} />}
              onClick={() => navigateTo('financial-tools', 'arbitrage')}
            >
              Calcular arbitraje
            </Button>
            <Button size="sm" icon={<FileDown size={15} />} onClick={() => navigateTo('financial-tools', 'dossier')}>
              Exportar informe
            </Button>
          </>
        }
      />

      <section id="quotes-section" aria-label="Cotizaciones del dólar">
        <DollarLadder quotes={data.quotes} />
      </section>

      <section id="macro-section" aria-labelledby="macro-title">
        <h2 id="macro-title" className="mb-3">
          La economía hoy
        </h2>
        {data.kpis.length > 0 ? (
          <MacroPanel kpis={data.kpis} />
        ) : (
          <p role="status" className="app-card-surface p-5 text-sm text-muted">
            El servidor está despertando. Estos datos aparecen solos en menos de un minuto.
          </p>
        )}
      </section>

      <section id="breach-section" className="grid gap-4 sm:gap-6 xl:grid-cols-3">
        {official && ccl && (
          <div className="xl:col-span-2 min-w-0">
            <BreachHistoryChart current={{ official: official.amount, ccl: ccl.amount }} />
          </div>
        )}
        <ExecutiveSummaryCard />
      </section>
    </div>
  );
};
