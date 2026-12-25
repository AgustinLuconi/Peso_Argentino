import React from 'react';
import { AnimatedNumber } from '@core/ui/components/AnimatedNumber';
import { TrendIndicator } from '@core/ui/components/TrendIndicator';
import { fixed } from '@core/utils/format';
import { MarketIndexData } from '../application/MarketRepositoryPort';
import { formatAsOf, NO_DATA } from './marketFormat';

const PREFIX = { ARS: '$ ', USD: 'US$ ' } as const;

export const MervalIndicesHeader: React.FC<{ indices: readonly MarketIndexData[] }> = ({ indices }) => (
  <div className="app-card-surface overflow-hidden">
    <dl className="grid grid-cols-2 xl:grid-cols-4 gap-px bg-line">
      {indices.map((index) => (
        <div key={index.name} className="bg-card p-4 sm:p-5 min-w-0">
          <dt className="text-[13px] text-muted">{index.name}</dt>
          <dd className="mt-1 text-lg sm:text-2xl font-semibold">
            {index.value === null ? (
              <span className="text-base font-medium text-faint">{NO_DATA}</span>
            ) : (
              <AnimatedNumber
                value={index.value}
                format={(n) => `${index.currency ? PREFIX[index.currency] : ''}${fixed(n, n >= 100_000 ? 0 : 2)}`}
              />
            )}
          </dd>
          <dd className="num mt-1 flex flex-wrap items-baseline gap-x-2 text-xs text-faint">
            {index.variation24h !== null && <TrendIndicator value={index.variation24h} size="sm" />}
            {formatAsOf(index.asOf)}
          </dd>
        </div>
      ))}
    </dl>
  </div>
);
