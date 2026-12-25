import React from 'react';
import { PoliticalRiskIndex } from '../domain/PoliticalRiskIndex';
import { Card } from '@core/ui/components/Card';

export const GovernanceRadarCard: React.FC<{ riskIndex: PoliticalRiskIndex }> = ({ riskIndex }) => {
  const { scores } = riskIndex;
  const metrics = [
    { label: 'Disciplina fiscal', value: scores.fiscalDisciplineCredibility },
    { label: 'Previsibilidad regulatoria', value: scores.regulatoryPredictability },
    { label: 'Opinión pública', value: scores.publicOpinionSupport },
    { label: 'Apoyo en el Congreso', value: scores.congressionalSupport },
    { label: 'Gobernabilidad', value: scores.governabilityScore },
  ].sort((a, b) => b.value - a.value);

  return (
    <Card className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] lg:gap-12">
      <div>
        <h2>Riesgo político e institucional</h2>
        <p className="num mt-3 text-5xl font-semibold" style={{ fontStretch: '112%' }}>
          {scores.compositeIndex}
          <span className="text-lg font-normal text-faint"> de 100</span>
        </p>
        <p className="mt-2 text-[13px] text-muted">
          Índice compuesto de credibilidad fiscal, apoyo legislativo y clima regulatorio.
        </p>
      </div>
      <dl className="space-y-4">
        {metrics.map((m, i) => (
          <div key={m.label}>
            <dt className="flex items-baseline justify-between text-sm">
              {m.label}
              <span className="num font-semibold">{m.value}%</span>
            </dt>
            <dd className="mt-1.5 h-2 rounded-full bg-sunken overflow-hidden">
              <span
                className="block h-full rounded-full bg-brand grow-x"
                style={{ width: `${m.value}%`, animationDelay: `${i * 70}ms` }}
              />
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
};
