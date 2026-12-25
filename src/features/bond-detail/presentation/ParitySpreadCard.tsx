import React from 'react';
import { BondDetail } from '../domain/BondDetail';
import { Card } from '@core/ui/components/Card';
import { fixed } from '@core/utils/format';

const pesos = (n: number | null) => (n === null ? 'Sin datos' : `$ ${fixed(n, 2)}`);

export const ParitySpreadCard: React.FC<{ bond: BondDetail }> = ({ bond }) => {
  const parities = [
    { name: bond.ticker, value: bond.parity.value, bar: 'bg-brand' },
    ...(bond.counterpart ? [{ name: bond.counterpart.ticker, value: bond.counterpart.parity, bar: 'bg-brand/30' }] : []),
  ];

  return (
  <div className="space-y-4 sm:space-y-6">
    <Card>
      <h2>Paridad según la ley</h2>
      <dl className="mt-4 space-y-4">
        {parities.map((p) => (
          <div key={p.name}>
            <dt className="flex items-baseline justify-between text-sm">
              {p.name}
              <span className="num font-semibold">{fixed(p.value, 1)}%</span>
            </dt>
            <dd className="mt-1.5 h-2 rounded-full bg-sunken overflow-hidden">
              <span className={`block h-full rounded-full grow-x ${p.bar}`} style={{ width: `${p.value}%` }} />
            </dd>
          </div>
        ))}
      </dl>
      <p className="mt-4 text-[13px] leading-relaxed text-muted">
        La diferencia es lo que el mercado paga por tener tribunales extranjeros.
      </p>
    </Card>

    <Card>
      <h2>Canje de MEP a cable</h2>
      <dl className="num mt-3 divide-y divide-line text-sm">
        {[
          ['Dólar MEP implícito', pesos(bond.implicitMepDollar)],
          ['Dólar CCL implícito', pesos(bond.implicitCclDollar)],
          ['Diferencia', bond.canjeRatio?.format() ?? 'Sin datos'],
        ].map(([term, value]) => (
          <div key={term} className="flex items-baseline justify-between gap-3 py-2.5 last:pb-0">
            <dt className="text-muted">{term}</dt>
            <dd className="font-semibold">{value}</dd>
          </div>
        ))}
      </dl>
    </Card>
  </div>
);
};
