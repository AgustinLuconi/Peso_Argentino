import React from 'react';
import { BondDetail } from '../domain/BondDetail';
import { fixed } from '@core/utils/format';

export const BondHeaderMetrics: React.FC<{ bond: BondDetail }> = ({ bond }) => {
  const metrics = [
    { label: 'Precio en dólares (MEP)', value: bond.priceMep.format(), note: bond.priceArs.format() },
    { label: 'TIR anual', value: bond.tir.format({ showSign: false }), note: 'Si se mantiene hasta el vencimiento' },
    { label: 'Paridad', value: bond.parity.format({ showSign: false }), note: 'Sobre el valor técnico' },
    { label: 'Duración modificada', value: `${String(bond.modifiedDuration).replace('.', ',')} años`, note: 'Sensibilidad a la tasa' },
    { label: 'Cupón vigente', value: bond.couponRate.format({ showSign: false }), note: 'Sube por semestre' },
    { label: 'Vencimiento', value: bond.maturityDate, note: 'Amortización total' },
    { label: 'Dólar MEP implícito', value: `$ ${fixed(bond.implicitMepDollar, 2)}`, note: `${bond.ticker} contra ${bond.ticker}D` },
    { label: 'Canje MEP a CCL', value: bond.canjeRatio.format(), note: `CCL implícito $ ${fixed(bond.implicitCclDollar, 2)}` },
  ];

  return (
    <div className="app-card-surface overflow-hidden">
      <dl className="grid grid-cols-2 xl:grid-cols-4 gap-px bg-line">
        {metrics.map((m) => (
          <div key={m.label} className="bg-card p-4 sm:p-5 min-w-0">
            <dt className="text-[13px] text-muted">{m.label}</dt>
            <dd className="num mt-1 text-lg sm:text-xl font-semibold">{m.value}</dd>
            <dd className="num mt-0.5 text-xs text-faint">{m.note}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
};
