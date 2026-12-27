import React, { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Badge } from '@core/ui/components/Badge';
import { Button } from '@core/ui/components/Button';
import { Card } from '@core/ui/components/Card';
import { LoadError } from '@core/ui/components/LoadError';
import { Loader } from '@core/ui/components/Loader';
import { PageHeader } from '@core/ui/components/PageHeader';
import { healthOf, SOURCES, SourcesReport, SourceStatus, timeAgo } from '../domain/DataSource';
import { getSourcesReport } from '../infrastructure/SourcesRepository';

const HEALTH = {
  ok: { label: 'Responde', variant: 'neutral' },
  failing: { label: 'Con fallas', variant: 'warn' },
  unknown: { label: 'Sin consultar', variant: 'outline' },
} as const;

const detailOf = (s: SourceStatus | undefined): string => {
  const health = healthOf(s);
  if (!s || health === 'unknown') return 'Todavía no se consultó';
  if (health === 'ok' && s.lastOkAt) return `Respondió ${timeAgo(s.lastOkAt)}${s.responseMs === null ? '' : `, en ${s.responseMs} ms`}`;
  return s.lastOkAt ? `Última respuesta ${timeAgo(s.lastOkAt)}` : 'No respondió desde que arrancó el servidor';
};

export const DataSourcesView: React.FC = () => {
  const [report, setReport] = useState<SourcesReport | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getSourcesReport().then(setReport, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  if (failed) {
    return (
      <LoadError title="No pudimos ver el estado de las fuentes" detail="El servidor no respondió. Probá de nuevo en un minuto." onRetry={load} />
    );
  }
  if (!report) return <Loader label="Consultando el estado de las fuentes" />;

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Fuentes de datos"
        subtitle="De dónde sale cada valor y cómo está respondiendo. Si una fuente falla, usamos su último dato por un tiempo; después, la app dice que no hay datos."
        actions={
          <Button size="sm" variant="outline" icon={<RefreshCw size={15} />} onClick={load}>
            Actualizar
          </Button>
        }
      />
      <Card>
        <ul className="-my-4">
          {SOURCES.map((source) => {
            const status = report.sources.find((s) => s.id === source.id);
            const health = HEALTH[healthOf(status)];
            return (
              <li
                key={source.id}
                className="grid gap-x-6 gap-y-1.5 py-4 border-t border-line first:border-t-0 md:grid-cols-[1fr_20rem_7rem] md:items-center"
              >
                <div className="min-w-0">
                  <a href={source.url} target="_blank" rel="noopener noreferrer" className="font-medium text-ink hover:text-brand hover:underline">
                    {source.name}
                  </a>
                  <p className="text-sm text-muted">{source.provides}</p>
                </div>
                <p className="num text-[13px] text-muted">{detailOf(status)}</p>
                <Badge variant={health.variant} className="md:justify-self-end">
                  {health.label}
                </Badge>
              </li>
            );
          })}
        </ul>
      </Card>
      <p className="max-w-[80ch] text-[13px] leading-relaxed text-muted">
        Son mediciones del servidor desde que arrancó, {timeAgo(report.since)}. El tiempo es la mediana de las últimas consultas. La balanza comercial y las
        cifras del RIGI se cargan a mano, con su fecha.
      </p>
    </div>
  );
};
