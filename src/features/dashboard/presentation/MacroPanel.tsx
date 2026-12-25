import React from 'react';
import { MiniSparkline } from '@core/ui/components/MiniSparkline';
import { TrendIndicator } from '@core/ui/components/TrendIndicator';
import { MacroKpi } from '../domain/MacroKpi';

export const LOWER_IS_BETTER: ReadonlySet<string> = new Set(['riesgo-pais', 'inflacion-mensual', 'brecha-promedio']);

/** Indicadores macro en una sola superficie, separados por líneas. */
export const MacroPanel: React.FC<{ kpis: MacroKpi[] }> = ({ kpis }) => (
  <div className="app-card-surface overflow-hidden">
    <dl className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-px bg-line [&>*:last-child:nth-child(odd)]:col-span-2 md:[&>*:last-child:nth-child(odd)]:col-span-2 xl:[&>*:last-child:nth-child(odd)]:col-span-1">
      {kpis.map((kpi) => (
        <div key={kpi.id} className="bg-card p-4 sm:p-5 flex flex-col min-w-0">
          <dt className="text-[13px] text-muted">{kpi.title.split('(')[0].trim()}</dt>
          <dd className="num mt-1 text-lg sm:text-xl font-semibold">{kpi.value}</dd>
          <dd className="mt-1 flex flex-wrap items-baseline gap-x-2 text-xs text-faint">
            {kpi.variation && <TrendIndicator value={kpi.variation.value} size="sm" lowerIsBetter={LOWER_IS_BETTER.has(kpi.id)} />}
            {kpi.period}
          </dd>
          <dd className="mt-auto pt-3">
            <MiniSparkline data={kpi.historicalSeries} className="!text-brand" />
          </dd>
        </div>
      ))}
    </dl>
  </div>
);
