import React, { useEffect, useMemo, useState } from 'react';
import { Card } from '@core/ui/components/Card';
import { LineChart } from '@core/ui/components/LineChart';
import { Segmented } from '@core/ui/components/Segmented';
import { breachPercent, BreachPoint, BreachTimeframe, selectPeriod } from '../domain/BreachHistory';
import { getBreachHistory } from '../infrastructure/BreachHistoryRepository';

const TIMEFRAMES = [
  { id: '1M', label: '1 mes' },
  { id: '3M', label: '3 meses' },
  { id: '6M', label: '6 meses' },
  { id: '1Y', label: '1 año' },
  { id: '3Y', label: '3 años' },
  { id: 'ALL', label: 'Todo' },
] as const satisfies readonly { id: BreachTimeframe; label: string }[];

/** Mismos cortes que `getBreachState`. */
const ZONES = [
  { from: 0, to: 20, className: 'fill-up/10' },
  { from: 20, to: 45, className: 'fill-warn/10' },
  { from: 45, to: 1000, className: 'fill-down/10' },
] as const;

export interface BreachHistoryChartProps {
  /** Valores de hoy: son el último punto de la serie. */
  readonly current: { readonly official: number; readonly ccl: number };
}

const pct = (v: number) => `${v.toLocaleString('es-AR', { maximumFractionDigits: 1 })}%`;
const dayLabel = (date: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${date}T12:00:00`).toLocaleDateString('es-AR', options);
const ars = (v: number) => `$ ${v.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`;

export const BreachHistoryChart: React.FC<BreachHistoryChartProps> = ({ current }) => {
  const [timeframe, setTimeframe] = useState<BreachTimeframe>('3Y');

  const [history, setHistory] = useState<readonly BreachPoint[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);

  useEffect(() => {
    let alive = true;
    getBreachHistory()
      .then((rows) => alive && setHistory(rows))
      .catch((error) => {
        console.warn('[BreachHistoryChart]', error);
        if (alive) setHasFailed(true);
      });
    return () => {
      alive = false;
    };
  }, []);

  const points = useMemo(() => {
    const isShort = timeframe === '1M' || timeframe === '3M' || timeframe === '6M';
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Argentina/Buenos_Aires' });
    return [
      ...selectPeriod(history ?? [], timeframe)
        .filter((p) => p.date < today)
        .map((p) => ({
          label: dayLabel(p.date, { day: 'numeric', month: 'long', year: 'numeric' }),
          timestamp: dayLabel(p.date, isShort ? { day: '2-digit', month: '2-digit' } : { month: 'short', year: '2-digit' }),
          value: breachPercent(p),
          oficial: p.official,
          ccl: p.ccl,
        })),
      { label: 'Hoy', timestamp: 'Hoy', value: breachPercent(current), oficial: current.official, ccl: current.ccl },
    ];
  }, [history, timeframe, current.ccl, current.official]);

  const [selected, setSelected] = useState<number | null>(null);
  const activeIndex = Math.min(selected ?? points.length - 1, points.length - 1);
  const active = points[activeIndex];

  return (
    <Card className="h-full">
      <div className="flex flex-col xl:flex-row xl:items-start justify-between gap-3">
        <div>
          <h2>Cómo llegó hasta acá</h2>
          <p className="mt-0.5 text-[13px] text-muted">Brecha entre el contado con liqui y el oficial</p>
        </div>
        <Segmented
          options={TIMEFRAMES}
          value={timeframe}
          onChange={(tf) => {
            setTimeframe(tf);
            setSelected(null);
          }}
          label="Período"
        />
      </div>

      <p className="num mt-4 flex flex-wrap items-baseline gap-x-4 gap-y-1 text-[13px] text-muted" aria-live="polite">
        <span className="text-xl font-semibold text-ink">{pct(active.value)}</span>
        <span>{active.label}</span>
        <span>Oficial {ars(active.oficial)}</span>
        <span>CCL {ars(active.ccl)}</span>
      </p>

      <div className="mt-3">
        {history ? (
        <LineChart
          points={points.map((p) => ({ label: p.timestamp, value: p.value }))}
          format={pct}
          min={0}
          bands={ZONES}
          activeIndex={activeIndex}
          onActiveChange={setSelected}
          ariaLabel={`Historia de la brecha. Hoy: ${pct(points[points.length - 1].value)}`}
        />
        ) : (
          <p role="status" className="grid min-h-[16rem] place-items-center text-center text-sm text-muted">
            {hasFailed
              ? 'No pudimos traer el historial. Volvé a entrar en un minuto.'
              : 'Buscando el historial'}
          </p>
        )}
      </div>

      <ul className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-muted">
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-up/30" /> Comprimida, menos de 20%
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-warn/30" /> Moderada, 20 a 45%
        </li>
        <li className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-sm bg-down/30" /> Tensión, más de 45%
        </li>
        <li>Fuente: ArgentinaDatos</li>
      </ul>
    </Card>
  );
};
