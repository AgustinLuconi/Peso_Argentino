import React, { useState } from 'react';
import { Button } from '@core/ui/components/Button';
import { fixed } from '@core/utils/format';
import { MarketAsset } from '../domain/MarketAsset';
import { MarketAssetTable } from './MarketAssetTable';
import { formatSource, formatValue } from './marketFormat';
import { CurvePoint, YieldCurveChart } from './YieldCurveChart';

export interface SovereignBondsCurveViewProps {
  readonly bonds: readonly MarketAsset[];
  readonly onSelect: (ticker: string) => void;
  readonly onOpenBond?: (ticker: string) => void;
}

const pointsFor = (bonds: readonly MarketAsset[], law: MarketAsset['legislation']): CurvePoint[] =>
  bonds.flatMap((b) =>
    b.legislation === law && b.tirPercent !== undefined && b.modifiedDurationYears !== undefined
      ? [{ id: b.ticker, x: b.modifiedDurationYears, y: b.tirPercent }]
      : []
  );

export const SovereignBondsCurveView: React.FC<SovereignBondsCurveViewProps> = ({ bonds, onSelect, onOpenBond }) => {
  const [selectedId, setSelectedId] = useState('AL30D');
  const local = pointsFor(bonds, 'ARGENTINA');
  const foreign = pointsFor(bonds, 'NEW_YORK');
  const withYield = bonds.filter((b) => b.tirPercent !== undefined);
  const selected = withYield.find((b) => b.ticker === selectedId) ?? withYield[0];

  return (
    <div className="space-y-6">
      {selected && (
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_16rem]">
          <YieldCurveChart
            series={[
              { name: 'Ley argentina', tone: 'brand', points: local },
              { name: 'Ley de Nueva York', tone: 'sol', points: foreign },
            ]}
            xLabel="Duración, en años"
            formatX={(v) => fixed(v, 0)}
            selectedId={selected.ticker}
            onSelect={setSelectedId}
            ariaLabel="Curva de rendimiento de los bonos en dólares"
          />
          <div className="rounded-xl bg-sunken p-4" aria-live="polite">
            <p className="font-semibold">{selected.ticker}</p>
            <p className="text-[13px] text-muted">{selected.name}</p>
            <dl className="num mt-3 divide-y divide-line text-sm">
              {[
                ['Precio', formatValue(selected, selected.price)],
                ['TIR anual', `${fixed(selected.tirPercent ?? 0, 2)}%`],
                ['Paridad', `${fixed(selected.parityPercent ?? 0, 1)}%`],
                ['Cupón vigente', `${fixed(selected.couponPercent ?? 0, 2)}%`],
              ].map(([label, value]) => (
                <div key={label} className="flex justify-between gap-3 py-2">
                  <dt className="text-muted">{label}</dt>
                  <dd className="font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
            <p className="num text-[11px] text-faint">{formatSource(selected)}</p>
            {onOpenBond && (
              <Button size="sm" className="mt-3 w-full" onClick={() => onOpenBond(selected.ticker.replace(/D$/, ''))}>
                Calcular inversión
              </Button>
            )}
          </div>
        </div>
      )}
      <MarketAssetTable assets={bonds} kind="bonds" onSelect={onSelect} exportName="bonos_en_dolares" />
      <p className="text-[13px] text-muted max-w-[75ch]">
        La TIR y la paridad se calculan con el último precio y los pagos del canje de 2020. Para los BOPREAL mostramos solo
        el precio.
      </p>
    </div>
  );
};
