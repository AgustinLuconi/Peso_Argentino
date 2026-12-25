import React from 'react';
import { useApp } from '@app/providers/AppContext';
import { Money } from '@core/domain/Money';
import { BcraBalanceSheet } from '../domain/BcraBalanceSheet';

export const BcraBalanceCard: React.FC<{ balance: BcraBalanceSheet }> = ({ balance }) => {
  const { displayCurrency, referenceUsdRate } = useApp();
  const other = displayCurrency === 'ARS' ? 'USD' : 'ARS';

  const show = (amount: number, currency: 'ARS' | 'USD', target: 'ARS' | 'USD') =>
    (currency === target
      ? Money.of(amount, currency)
      : Money.convert(amount, currency, target, referenceUsdRate)
    ).format({ compact: true });

  const totals = [
    { label: 'Reservas brutas', amount: balance?.grossReservesUsd?.amount ?? 0, currency: 'USD', note: 'US$ 145 M más en la última rueda' },
    { label: 'Reservas netas', amount: balance?.netReservesUsd?.amount ?? 0, currency: 'USD', note: 'En terreno positivo' },
    { label: 'Base monetaria', amount: balance?.monetaryBaseArs?.amount ?? 0, currency: 'ARS', note: 'Circulante más encajes' },
    { label: 'Depósitos privados en dólares', amount: balance?.privateDepositsUsd?.amount ?? 0, currency: 'USD', note: 'Máximo de la década' },
  ] as const;

  const cash = balance?.circulatingCashArs?.amount ?? 0;
  const reserves = balance?.bankReservesArs?.amount ?? 0;
  const base = cash + reserves || 1;

  return (
    <section aria-labelledby="balance-title" className="app-card-surface overflow-hidden">
      <h2 id="balance-title" className="px-4 sm:px-6 py-4 border-b border-line">
        Balance del BCRA
      </h2>
      <dl className="grid sm:grid-cols-2 xl:grid-cols-4 gap-px bg-line">
        {totals.map((t) => (
          <div key={t.label} className="bg-card p-4 sm:px-6 sm:py-5">
            <dt className="text-[13px] text-muted">{t.label}</dt>
            <dd className="num mt-1 text-xl font-semibold">{show(t.amount, t.currency, displayCurrency)}</dd>
            <dd className="num mt-0.5 text-[13px] text-muted">{show(t.amount, t.currency, other)}</dd>
            <dd className="mt-2 text-xs text-faint">{t.note}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-12 px-4 sm:px-6 py-5 border-t border-line">
        <div>
          <h3 className="text-sm">De qué se compone la base monetaria</h3>
          <div className="mt-3 flex h-2 rounded-full overflow-hidden gap-0.5" aria-hidden>
            <span className="bg-brand grow-x" style={{ width: `${(cash / base) * 100}%` }} />
            <span className="bg-brand/30 grow-x" style={{ width: `${(reserves / base) * 100}%` }} />
          </div>
          <dl className="mt-3 space-y-2 text-sm">
            <div className="flex justify-between gap-4">
              <dt className="flex items-center gap-2 text-muted">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand shrink-0" /> Billetes en poder del público
              </dt>
              <dd className="num font-semibold whitespace-nowrap">{show(cash, 'ARS', displayCurrency)}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="flex items-center gap-2 text-muted">
                <span className="h-2.5 w-2.5 rounded-sm bg-brand/30 shrink-0" /> Encajes de los bancos
              </dt>
              <dd className="num font-semibold whitespace-nowrap">{show(reserves, 'ARS', displayCurrency)}</dd>
            </div>
          </dl>
        </div>
        <div>
          <h3 className="text-sm">Pasivos y absorción de pesos</h3>
          <dl className="mt-1 divide-y divide-line text-sm">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">Pases pasivos</dt>
              <dd className="num font-semibold">{show(balance?.pasesBcraArs?.amount ?? 0, 'ARS', displayCurrency)}</dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">LEFI del Tesoro</dt>
              <dd className="num font-semibold whitespace-nowrap">{show(balance?.lefiTreasuryArs?.amount ?? 0, 'ARS', displayCurrency)}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
};
