import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@core/ui/components/Button';
import { Card } from '@core/ui/components/Card';
import { Segmented } from '@core/ui/components/Segmented';
import { BillVote, CongressOverview } from '../domain/BillVote';
import { getCongressVotes } from '../infrastructure/CongressRepository';

const PAGE = 6;
const DAY = new Intl.DateTimeFormat('es-AR', { timeZone: 'UTC', day: 'numeric', month: 'numeric', year: 'numeric' });

const VoteRow: React.FC<{ vote: BillVote }> = ({ vote }) => {
  const total = vote.yes + vote.no + vote.abstentions;
  return (
    <li className="grid gap-x-8 gap-y-3 md:grid-cols-[1fr_18rem] md:items-center py-4 border-t border-line">
      <div className="min-w-0">
        <p className="font-medium leading-snug text-ink text-pretty">{vote.bill}</p>
        <p className="mt-1 text-[13px] text-muted">
          {vote.isLaw ? 'Convertido en ley' : vote.approved ? 'Aprobado' : 'Rechazado'} en {vote.chamber === 'Senado' ? 'el Senado' : 'Diputados'} el {DAY.format(new Date(vote.day))}
          {vote.otherVotes > 0 && `. Además, ${vote.otherVotes} ${vote.otherVotes === 1 ? 'votación' : 'votaciones'} por artículos`}
        </p>
      </div>
      <div>
        <div className="flex h-2 gap-0.5 overflow-hidden rounded" aria-hidden>
          <span className="bg-brand" style={{ width: `${(vote.yes / total) * 100}%` }} />
          <span className="bg-sol" style={{ width: `${(vote.no / total) * 100}%` }} />
          <span className="flex-1 bg-sunken" />
        </div>
        <p className="mt-1.5 flex justify-between gap-3 text-[13px] text-muted">
          <span>
            <span className="num font-semibold text-ink">{vote.yes}</span> a favor
          </span>
          {vote.abstentions > 0 && (
            <span>
              <span className="num">{vote.abstentions}</span> {vote.abstentions === 1 ? 'abstención' : 'abstenciones'}
            </span>
          )}
          <span>
            <span className="num font-semibold text-ink">{vote.no}</span> en contra
          </span>
        </p>
      </div>
    </li>
  );
};

/** Votaciones de proyectos completos, según los registros de cada cámara. */
export const CongressVotes: React.FC = () => {
  const [data, setData] = useState<CongressOverview | null>(null);
  const [failed, setFailed] = useState(false);
  const [scope, setScope] = useState<'economic' | 'all'>('economic');
  const [visible, setVisible] = useState(PAGE);

  const load = useCallback(() => {
    setFailed(false);
    getCongressVotes().then(setData, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const votes = data?.votes.filter((v) => scope === 'all' || v.isEconomic) ?? [];

  return (
    <Card>
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 pb-4">
        <div>
          <h2>Últimas votaciones en el Congreso</h2>
          <p className="mt-1 max-w-[62ch] text-sm text-muted">
            Un proyecto es ley recién cuando lo aprueban las dos cámaras.
          </p>
        </div>
        <Segmented
          label="Qué votaciones mostrar"
          className="self-start shrink-0"
          value={scope}
          onChange={(id) => {
            setScope(id);
            setVisible(PAGE);
          }}
          options={[
            { id: 'economic', label: 'Economía' },
            { id: 'all', label: 'Todas' },
          ]}
        />
      </div>

      {failed && (
        <div role="alert" className="flex flex-wrap items-center gap-3 pt-4 border-t border-line text-sm text-muted">
          No pudimos traer las votaciones.
          <Button size="sm" variant="outline" onClick={load}>
            Reintentar
          </Button>
        </div>
      )}
      {!failed && !data && (
        <p role="status" className="pt-4 border-t border-line text-sm text-muted">
          Buscando las votaciones…
        </p>
      )}
      {data && votes.length === 0 && (
        <p className="pt-4 border-t border-line text-sm text-muted">No hay votaciones de economía en los últimos registros.</p>
      )}
      <ul>
        {votes.slice(0, visible).map((v) => (
          <VoteRow key={v.id} vote={v} />
        ))}
      </ul>
      {votes.length > visible && (
        <Button variant="outline" size="sm" className="mt-2" onClick={() => setVisible((n) => n + PAGE * 2)}>
          Ver más votaciones
        </Button>
      )}
      {data && (
        <p className="mt-4 text-[13px] text-muted">
          Registros de cada cámara, reunidos por ArgentinaDatos. Pueden demorar en publicarse.
          {data.missing.length > 0 && ` Ahora faltan los de ${data.missing.join(' y ')}.`}
        </p>
      )}
    </Card>
  );
};
