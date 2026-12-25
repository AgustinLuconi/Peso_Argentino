import React, { useMemo, useState } from 'react';
import { Card } from '@core/ui/components/Card';
import { LineChart } from '@core/ui/components/LineChart';
import { Segmented } from '@core/ui/components/Segmented';

export type BreachTimeframe = '1M' | '3M' | '6M' | '1Y' | '3Y' | 'ALL';

interface HistoricalBreachPoint {
  label: string;
  timestamp: string;
  value: number; // Porcentaje de brecha CCL vs Oficial
  oficial: number;
  ccl: number;
}

const MULTI_YEAR_BREACH_DATA: Record<BreachTimeframe, HistoricalBreachPoint[]> = {
  '1M': [
    { label: '27 Jul', timestamp: '27 Jul', value: 14.8, oficial: 1195, ccl: 1372 },
    { label: '03 Ago', timestamp: '03 Ago', value: 14.2, oficial: 1200, ccl: 1370 },
    { label: '10 Ago', timestamp: '10 Ago', value: 13.9, oficial: 1202, ccl: 1369 },
    { label: '17 Ago', timestamp: '17 Ago', value: 14.5, oficial: 1205, ccl: 1380 },
    { label: '24 Ago', timestamp: '24 Ago', value: 14.1, oficial: 1208, ccl: 1378 },
    { label: '27 Ago', timestamp: 'Hoy', value: 14.08, oficial: 1210, ccl: 1380 },
  ],
  '3M': [
    { label: 'Jun 2026', timestamp: 'Jun 26', value: 16.5, oficial: 1180, ccl: 1375 },
    { label: 'Jun 15', timestamp: '15 Jun', value: 15.8, oficial: 1188, ccl: 1376 },
    { label: 'Jul 2026', timestamp: 'Jul 26', value: 15.2, oficial: 1195, ccl: 1376 },
    { label: 'Jul 15', timestamp: '15 Jul', value: 14.6, oficial: 1200, ccl: 1375 },
    { label: 'Ago 2026', timestamp: 'Ago 26', value: 14.1, oficial: 1208, ccl: 1378 },
    { label: '27 Ago', timestamp: 'Hoy', value: 14.08, oficial: 1210, ccl: 1380 },
  ],
  '6M': [
    { label: 'Mar 2026', timestamp: 'Mar 26', value: 19.4, oficial: 1150, ccl: 1373 },
    { label: 'Abr 2026', timestamp: 'Abr 26', value: 18.2, oficial: 1162, ccl: 1374 },
    { label: 'May 2026', timestamp: 'May 26', value: 17.1, oficial: 1175, ccl: 1376 },
    { label: 'Jun 2026', timestamp: 'Jun 26', value: 16.5, oficial: 1180, ccl: 1375 },
    { label: 'Jul 2026', timestamp: 'Jul 26', value: 14.8, oficial: 1195, ccl: 1372 },
    { label: 'Ago 2026', timestamp: 'Hoy', value: 14.08, oficial: 1210, ccl: 1380 },
  ],
  '1Y': [
    { label: 'Sep 2025', timestamp: 'Sep 25', value: 24.8, oficial: 1040, ccl: 1298 },
    { label: 'Nov 2025', timestamp: 'Nov 25', value: 22.5, oficial: 1070, ccl: 1311 },
    { label: 'Ene 2026', timestamp: 'Ene 26', value: 21.0, oficial: 1110, ccl: 1343 },
    { label: 'Mar 2026', timestamp: 'Mar 26', value: 19.4, oficial: 1150, ccl: 1373 },
    { label: 'May 2026', timestamp: 'May 26', value: 17.1, oficial: 1175, ccl: 1376 },
    { label: 'Jul 2026', timestamp: 'Jul 26', value: 14.8, oficial: 1195, ccl: 1372 },
    { label: 'Ago 2026', timestamp: 'Hoy', value: 14.08, oficial: 1210, ccl: 1380 },
  ],
  '3Y': [
    { label: 'Ago 2023', timestamp: 'Ago 23', value: 102.8, oficial: 350, ccl: 710 },
    { label: 'Oct 2023', timestamp: 'Oct 23', value: 191.4, oficial: 350, ccl: 1020 },
    { label: 'Dic 2023', timestamp: 'Dic 23', value: 26.2, oficial: 800, ccl: 1010 },
    { label: 'Jun 2024', timestamp: 'Jun 24', value: 41.4, oficial: 905, ccl: 1280 },
    { label: 'Dic 2024', timestamp: 'Dic 24', value: 16.3, oficial: 1015, ccl: 1180 },
    { label: 'Jun 2025', timestamp: 'Jun 25', value: 12.0, oficial: 1080, ccl: 1210 },
    { label: 'Dic 2025', timestamp: 'Dic 25', value: 6.5, oficial: 1150, ccl: 1225 },
    { label: 'Ago 2026', timestamp: 'Hoy', value: 14.08, oficial: 1210, ccl: 1380 },
  ],
  'ALL': [
    { label: 'Ene 2022', timestamp: '2022', value: 99.0, oficial: 103, ccl: 205 },
    { label: 'Jul 2022', timestamp: 'Jul 22', value: 150.7, oficial: 130, ccl: 326 },
    { label: 'Ene 2023', timestamp: '2023', value: 95.0, oficial: 177, ccl: 344 },
    { label: 'Oct 2023', timestamp: 'Oct 23', value: 191.4, oficial: 350, ccl: 1020 },
    { label: 'Dic 2023', timestamp: 'Dic 23', value: 26.2, oficial: 800, ccl: 1010 },
    { label: 'Jun 2024', timestamp: '2024', value: 41.4, oficial: 905, ccl: 1280 },
    { label: 'Dic 2024', timestamp: 'Dic 24', value: 16.3, oficial: 1015, ccl: 1180 },
    { label: 'Jun 2025', timestamp: '2025', value: 12.0, oficial: 1080, ccl: 1210 },
    { label: 'Dic 2025', timestamp: 'Dic 25', value: 6.5, oficial: 1150, ccl: 1225 },
    { label: 'Ago 2026', timestamp: 'Hoy', value: 14.08, oficial: 1210, ccl: 1380 },
  ],
};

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
  /** Valores de hoy: reemplazan al último punto de la serie. */
  readonly current: { readonly official: number; readonly ccl: number };
}

const pct = (v: number) => `${v.toLocaleString('es-AR', { maximumFractionDigits: 1 })}%`;
const ars = (v: number) => `$ ${v.toLocaleString('es-AR', { maximumFractionDigits: 0 })}`;

export const BreachHistoryChart: React.FC<BreachHistoryChartProps> = ({ current }) => {
  const [timeframe, setTimeframe] = useState<BreachTimeframe>('3Y');

  const points = useMemo<HistoricalBreachPoint[]>(
    () => [
      ...MULTI_YEAR_BREACH_DATA[timeframe].slice(0, -1),
      {
        label: 'Hoy',
        timestamp: 'Hoy',
        value: (current.ccl / current.official - 1) * 100,
        oficial: current.official,
        ccl: current.ccl,
      },
    ],
    [timeframe, current.ccl, current.official]
  );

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
        <LineChart
          points={points.map((p) => ({ label: p.timestamp, value: p.value }))}
          format={pct}
          min={0}
          bands={ZONES}
          activeIndex={activeIndex}
          onActiveChange={setSelected}
          ariaLabel={`Historia de la brecha. Hoy: ${pct(points[points.length - 1].value)}`}
        />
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
      </ul>
    </Card>
  );
};
