import React from 'react';
import { Card } from '@core/ui/components/Card';
import { decimal } from '@core/utils/format';
import { RIGI } from '../domain/officialRecords';

const Progress: React.FC<{ label: string; approved: string; submitted: string; share: number }> = ({
  label,
  approved,
  submitted,
  share,
}) => (
  <div>
    <p className="text-sm text-muted">{label}</p>
    <p className="mt-1 num text-2xl font-semibold text-ink">{approved}</p>
    <div className="mt-3 h-2 rounded bg-sunken overflow-hidden" aria-hidden>
      <div className="h-full rounded bg-brand" style={{ width: `${share * 100}%` }} />
    </div>
    <p className="mt-1.5 text-[13px] text-muted">de {submitted}</p>
  </div>
);

export const RigiCard: React.FC = () => (
  <Card>
    <h2>Inversiones del RIGI</h2>
    <p className="mt-1 text-sm text-muted">Régimen de Incentivo para Grandes Inversiones: aprobado sobre lo presentado.</p>
    <div className="mt-5 grid gap-6 sm:grid-cols-2 lg:grid-cols-1 xl:grid-cols-2">
      <Progress
        label="Proyectos aprobados"
        approved={decimal(RIGI.approvedProjects)}
        submitted={`${decimal(RIGI.submittedProjects)} presentados`}
        share={RIGI.approvedProjects / RIGI.submittedProjects}
      />
      <Progress
        label="Inversión aprobada"
        approved={`US$ ${decimal(RIGI.approvedUsdMillions)} M`}
        submitted={`US$ ${decimal(RIGI.submittedUsdMillions)} M presentados`}
        share={RIGI.approvedUsdMillions / RIGI.submittedUsdMillions}
      />
    </div>
    <p className="mt-5 text-[13px] leading-relaxed text-muted">
      Datos al {RIGI.asOf}, según{' '}
      <a className="text-brand hover:underline" href={RIGI.source.url} target="_blank" rel="noopener noreferrer">
        {RIGI.source.label}
      </a>
      . Se cargan a mano.{' '}
      <a className="text-brand hover:underline" href={RIGI.official} target="_blank" rel="noopener noreferrer">
        Ver la lista oficial
      </a>
    </p>
  </Card>
);
