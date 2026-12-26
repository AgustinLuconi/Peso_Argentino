import React, { useState } from 'react';
import { fixed } from '@core/utils/format';
import { MacroComparativeData } from '../domain/MacroComparativeSeries';
import { Card } from '@core/ui/components/Card';
import { Tabs } from '@core/ui/components/Tabs';
import { LineChart } from '@core/ui/components/LineChart';
import { useApp } from '@app/providers/AppContext';

type SeriesKey = 'inflation' | 'reserves' | 'monetaryBase' | 'tradeBalance';

export const MacroSeriesComparator: React.FC<{ series: MacroComparativeData }> = ({
  series,
}) => {
  const { displayCurrency: chosenCurrency, referenceUsdRate } = useApp();
  // Sin cotización del MEP cada serie se muestra en su moneda original
  const displayCurrency = referenceUsdRate > 0 ? chosenCurrency : null;
  const [activeSeriesKey, setActiveSeriesKey] = useState<SeriesKey>('inflation');
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const tabs = [
    { id: 'inflation', label: 'Inflación mensual' },
    { id: 'reserves', label: displayCurrency === 'ARS' ? 'Reservas ($ billones)' : 'Reservas BCRA (USD M)' },
    { id: 'monetaryBase', label: displayCurrency === 'USD' ? 'Base Monetaria (USD M)' : 'Base Monetaria ($ billones)' },
    { id: 'tradeBalance', label: displayCurrency === 'ARS' ? 'Balanza ($ billones)' : 'Superávit comercial (USD M)' },
  ];

  const currentSeries =
    activeSeriesKey === 'inflation'
      ? series.inflationIndec
      : activeSeriesKey === 'reserves'
      ? series.grossReservesSeries
      : activeSeriesKey === 'monetaryBase'
      ? series.monetaryBaseSeries
      : series.tradeBalanceSeries;

  const points = currentSeries.points;
  const activeIndex = Math.min(hoveredIndex ?? points.length - 1, points.length - 1);
  const active = points[activeIndex];
  const previous = points[activeIndex - 1];
  const change = active && previous ? active.value - previous.value : 0;

  const formatAxisTick = (val: number) =>
    activeSeriesKey === 'inflation' ? `${fixed(val, 0)}%` : val.toLocaleString('es-AR', { maximumFractionDigits: 1 });

  const getFullValueFormatted = (val: number) => {
    if (activeSeriesKey === 'inflation') {
      return `${fixed(val, 1)}%`;
    }
    if (activeSeriesKey === 'monetaryBase') {
      if (displayCurrency === 'USD') {
        const usdVal = (val * 1_000_000_000_000) / referenceUsdRate / 1_000_000;
        return `US$ ${usdVal.toLocaleString('es-AR', { maximumFractionDigits: 0 })} millones`;
      }
      return `$ ${val.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} billones`;
    }
    if (activeSeriesKey === 'reserves') {
      if (displayCurrency === 'ARS') {
        const arsVal = (val * 1_000_000 * referenceUsdRate) / 1_000_000_000_000;
        return `$ ${arsVal.toLocaleString('es-AR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })} billones`;
      }
      return `US$ ${val.toLocaleString('es-AR')} millones`;
    }
    if (displayCurrency === 'ARS') {
      const arsVal = (val * 1_000_000 * referenceUsdRate) / 1_000_000_000_000;
      return `$ ${arsVal.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} billones`;
    }
    return `US$ ${val.toLocaleString('es-AR')} millones`;
  };

  return (
    <Card>
      <h2>Series históricas</h2>
      <Tabs
        className="mt-1"
        tabs={tabs}
        activeTab={activeSeriesKey}
        onChange={(id) => {
          setActiveSeriesKey(id as SeriesKey);
          setHoveredIndex(null);
        }}
      />

      {active && (
        <p className="num mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[13px] text-muted" aria-live="polite">
          <span className="text-2xl font-semibold text-ink">{getFullValueFormatted(active.value)}</span>
          <span>{active.timestamp}</span>
          {previous && (
            <span>
              {change >= 0 ? '+' : '−'}
              {fixed(Math.abs(change), 2)} desde {previous.timestamp}
            </span>
          )}
          <span>
            Mínimo {fixed(currentSeries.minValue, 1)}, máximo {fixed(currentSeries.maxValue, 1)}
          </span>
        </p>
      )}

      {points.length === 0 ? (
        <p role="status" className="grid min-h-[16rem] place-items-center text-sm text-muted">
          La fuente no respondió, así que no hay datos para mostrar.
        </p>
      ) : (
      <div className="mt-3">
        <LineChart
          points={points.map((p) => ({ label: p.timestamp, value: p.value }))}
          format={formatAxisTick}
          min={activeSeriesKey === 'inflation' ? 0 : undefined}
          height={300}
          activeIndex={activeIndex}
          onActiveChange={setHoveredIndex}
          ariaLabel={currentSeries.name}
        />
      </div>
      )}
    </Card>
  );
};
