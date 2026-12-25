import React from 'react';
import { MarketIndexData } from '../application/MarketRepositoryPort';
import { TrendIndicator } from '@core/ui/components/TrendIndicator';
import { fixed } from '@core/utils/format';

export const MervalIndicesHeader: React.FC<{ indices: MarketIndexData[] }> = ({ indices }) => (
  <div className="app-card-surface overflow-hidden">
    <dl className="grid sm:grid-cols-2 xl:grid-cols-4 gap-px bg-line">
      {indices.map((index) => (
        <div key={index.name} className="bg-card p-4 sm:p-5">
          <dt className="flex items-baseline justify-between gap-3 text-[13px] text-muted">
            {index.name}
            <TrendIndicator value={index.variation24h} />
          </dt>
          <dd className="num mt-1 text-2xl font-semibold">{fixed(index.value, 2)}</dd>
          <dd className="num mt-1 text-xs text-faint">
            Volumen del día: {index.currency === 'USD' ? 'US$' : '$'} {fixed(index.volumeTotal / 1_000_000, 0)} M
          </dd>
        </div>
      ))}
    </dl>
  </div>
);
