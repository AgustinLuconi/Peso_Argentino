import React, { useMemo, useState } from 'react';
import { useApp } from '@app/providers/AppContext';
import { LineChart } from '@core/ui/components/LineChart';
import { Segmented } from '@core/ui/components/Segmented';
import { TrendIndicator } from '@core/ui/components/TrendIndicator';
import { AssetAnalysis } from '../application/MarketRepositoryPort';
import { coveredRanges, pointsInRange, PriceRangeId } from '../domain/priceRange';
import { formatValue } from './marketFormat';

const MIN_POINTS = 5;

const dayLabel = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('es-AR', options);
const longDay = (date: string) => dayLabel(date, { day: 'numeric', month: 'long', year: 'numeric' });

/** Pocos decimales en el eje: los que hagan falta para distinguir los valores. */
const axisFormat = (highest: number) => {
  const digits = highest >= 100 ? 0 : highest >= 10 ? 1 : 2;
  return (v: number) => v.toLocaleString('es-AR', { minimumFractionDigits: digits, maximumFractionDigits: digits });
};

export const AssetPriceChart: React.FC<{ asset: AssetAnalysis }> = ({ asset }) => {
  const { displayCurrency } = useApp();
  // Mientras el servidor se actualiza puede responder sin historial
  const history = asset.history ?? [];
  const dollarHistory = useMemo(
    () => history.flatMap((p) => (p.closeUsd === null ? [] : [{ ...p, close: p.closeUsd }])),
    [history]
  );
  const canUseDollars = dollarHistory.length >= MIN_POINTS;

  const [unit, setUnit] = useState<'own' | 'usd'>(displayCurrency === 'USD' ? 'usd' : 'own');
  const inDollars = canUseDollars && unit === 'usd';
  const series = inDollars ? dollarHistory : history;

  const ranges = coveredRanges(series);
  const [wanted, setWanted] = useState<PriceRangeId>('6M');
  const range = ranges.find((r) => r.id === wanted) ?? ranges.at(-1);
  const points = range ? pointsInRange(series, range.id) : series;
  const [selected, setSelected] = useState<number | null>(null);

  if (points.length < MIN_POINTS) {
    return <p className="text-sm text-muted">Todavía no tenemos historial de precios de este activo.</p>;
  }

  const activeIndex = Math.min(selected ?? points.length - 1, points.length - 1);
  const active = points[activeIndex];
  const first = points[0];
  const valueOf = (v: number) => formatValue(inDollars ? { currency: 'USD' } : asset, v);
  const highest = Math.max(...points.map((p) => p.close));

  return (
    <section aria-label="Historia del precio">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {ranges.length > 1 && range && (
          <Segmented
            label="Período"
            options={ranges}
            value={range.id}
            onChange={(id) => {
              setWanted(id);
              setSelected(null);
            }}
          />
        )}
        {canUseDollars && (
          <Segmented
            label="Moneda"
            options={[
              { id: 'own', label: 'Pesos' },
              { id: 'usd', label: 'Dólares' },
            ]}
            value={unit}
            onChange={(id) => {
              setUnit(id);
              setSelected(null);
            }}
          />
        )}
      </div>

      <p className="num mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[13px] text-muted" aria-live="polite">
        <span className="text-lg font-semibold text-ink">{valueOf(active.close)}</span>
        <span>Cierre del {longDay(active.date)}</span>
        {activeIndex > 0 && asset.unit !== 'percent' && (
          <span className="inline-flex items-baseline gap-1.5">
            <TrendIndicator value={(active.close / first.close - 1) * 100} /> desde el {dayLabel(first.date, { day: 'numeric', month: 'numeric', year: 'numeric' })}
          </span>
        )}
      </p>

      <div className="mt-3">
        <LineChart
          points={points.map((p) => ({
            label: dayLabel(p.date, range?.id === '1Y' ? { month: 'short', year: '2-digit' } : { day: '2-digit', month: '2-digit' }),
            value: p.close,
          }))}
          format={axisFormat(highest)}
          axisWidth={highest >= 100_000 ? 60 : 50}
          height={220}
          activeIndex={activeIndex}
          onActiveChange={setSelected}
          ariaLabel={`Precio de ${asset.name}, del ${longDay(first.date)} al ${longDay(points[points.length - 1].date)}. Usá las flechas para recorrerlo.`}
        />
      </div>

      {asset.category.startsWith('bonos-') && asset.unit !== 'percent' && asset.maturityDate && (
        <p className="mt-2 text-[13px] text-muted">No suma los intereses ni el capital que el bono fue pagando: cada pago baja su precio.</p>
      )}
      {asset.currency === 'ARS' && asset.unit !== 'percent' && (
        <p className="mt-2 text-[13px] text-muted">
          {inDollars
            ? 'Cada cierre, dividido por el contado con liquidación de ese día. Las cifras de abajo siguen en pesos.'
            : `En pesos de cada día, sin descontar la inflación.${canUseDollars ? ' En dólares se ve mejor si ganó o perdió valor.' : ''}`}
        </p>
      )}
    </section>
  );
};
