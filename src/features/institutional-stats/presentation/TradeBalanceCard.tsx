import React from 'react';
import { Card } from '@core/ui/components/Card';
import { fixed } from '@core/utils/format';

const inBillions = (usd: number) => `US$ ${fixed(usd / 1_000_000_000, 1)} mil M`;

export const TradeBalanceCard: React.FC<{
  tradeSummary: {
    exportsUsd: number;
    importsUsd: number;
    surplusUsd: number;
    period: string;
  };
}> = ({ tradeSummary }) => {
  const flows = [
    { name: 'Exportaciones', note: 'Agro, energía y minería', value: tradeSummary.exportsUsd, bar: 'bg-brand' },
    { name: 'Importaciones', note: 'Bienes de capital', value: tradeSummary.importsUsd, bar: 'bg-brand/30' },
  ];
  const max = Math.max(...flows.map((f) => f.value));
  const isSurplus = tradeSummary.surplusUsd >= 0;

  return (
    <Card className="space-y-5">
      <div>
        <h2>Balanza comercial</h2>
        <p className="mt-0.5 text-[13px] text-muted">{tradeSummary.period}, según el INDEC</p>
      </div>
      <div>
        <p className="label">{isSurplus ? 'Superávit' : 'Déficit'}</p>
        <p className={`num text-2xl font-semibold ${isSurplus ? 'text-up' : 'text-down'}`}>
          {inBillions(Math.abs(tradeSummary.surplusUsd))}
        </p>
      </div>
      <dl className="space-y-4">
        {flows.map((f) => (
          <div key={f.name}>
            <dt className="flex items-baseline justify-between gap-3 text-sm">
              {f.name}
              <span className="num font-semibold">{inBillions(f.value)}</span>
            </dt>
            <dd>
              <span className="mt-1.5 block h-2 rounded-full bg-sunken overflow-hidden">
                <span className={`block h-full rounded-full grow-x ${f.bar}`} style={{ width: `${(f.value / max) * 100}%` }} />
              </span>
              <span className="mt-1 block text-xs text-faint">{f.note}</span>
            </dd>
          </div>
        ))}
      </dl>
    </Card>
  );
};
