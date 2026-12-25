import React from 'react';
import { fixed } from '@core/utils/format';
import { RigiProjectSummary } from '../application/PoliticalRepositoryPort';
import { Card } from '@core/ui/components/Card';
import { Badge } from '@core/ui/components/Badge';
import { Flame, Pickaxe, Zap, Factory } from 'lucide-react';

export const RigiAndReformPillars: React.FC<{
  rigiSummary: RigiProjectSummary[];
  executiveBriefing: string;
}> = ({ rigiSummary, executiveBriefing }) => {
  const getIconForIndex = (index: number) => {
    switch (index) {
      case 0:
        return <Flame size={16} className="text-brand" />;
      case 1:
        return <Pickaxe size={16} className="text-ink" />;
      case 2:
        return <Zap size={16} className="text-up" />;
      default:
        return <Factory size={16} className="text-brand" />;
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Executive Briefing */}
      <Card className="space-y-3.5 lg:col-span-1">
        <div className="flex items-center justify-between border-b border-line pb-2.5">
          <h3 className="font-semibold text-sm sm:text-base text-ink">
            Síntesis de inteligencia política
          </h3>
          <Badge variant="brand">
            Perspectiva
          </Badge>
        </div>
        <p className="text-xs text-muted leading-relaxed">
          {executiveBriefing}
        </p>
        <div className="pt-2 border-t border-line text-xs text-faint">
          Factores monitoreados: gobernabilidad federal, relación con mandatarios provinciales y seguridad jurídica de contratos.
        </div>
      </Card>

      {/* RIGI Pipeline */}
      <Card className="space-y-3.5 lg:col-span-2">
        <div className="flex items-center justify-between border-b border-line pb-2.5">
          <h3 className="font-semibold text-sm sm:text-base text-ink">
            Radar RIGI: inversiones estratégicas en evaluación
          </h3>
          <Badge variant="neutral">
            Ley 27.742
          </Badge>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {rigiSummary.map((item, idx) => (
            <div
              key={idx}
              className="p-4 bg-sunken rounded-2xl space-y-1.5 transition-all duration-200"
            >
              <div className="flex items-center gap-2">
                {getIconForIndex(idx)}
                <span className="font-semibold text-xs text-ink truncate">
                  {item.sector}
                </span>
              </div>
              <div className="flex items-baseline justify-between pt-1">
                <span className="num font-semibold text-base text-ink">
                  US$ {fixed(item.totalInvestmentUsd / 1_000_000_000, 1)} mil M
                </span>
                <span className="text-[11px] num text-faint">
                  {item.approvedProjects} {item.approvedProjects === 1 ? 'proyecto' : 'proyectos'}
                </span>
              </div>
              <span className="text-xs text-muted block">
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};
