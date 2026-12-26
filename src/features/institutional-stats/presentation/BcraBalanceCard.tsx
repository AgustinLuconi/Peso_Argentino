import React from 'react';
import { useApp } from '@app/providers/AppContext';
import { Indicator, MacroOverview, shortDay } from '@core/domain/MacroOverview';
import { Money } from '@core/domain/Money';
import { fixed } from '@core/utils/format';

const NO_DATA = 'Sin datos';
const MILLION = 1_000_000;

const RATES = [
  ['deposits30', 'Plazo fijo a 30 días'],
  ['badlar', 'BADLAR, bancos privados'],
  ['tm20', 'TM20, bancos privados'],
  ['tamar', 'TAMAR, bancos privados'],
] as const;

/** Reservas, base monetaria, depósitos y tasas, tal como los publica el BCRA. */
export const BcraBalanceCard: React.FC<{ macro: MacroOverview }> = ({ macro }) => {
  const { displayCurrency, referenceUsdRate } = useApp();

  const show = (millions: number, currency: 'ARS' | 'USD', target: 'ARS' | 'USD') =>
    (currency === target
      ? Money.of(millions * MILLION, currency)
      : Money.convert(millions * MILLION, currency, target, referenceUsdRate)
    ).format({ compact: true });

  const note = (i: Indicator, currency: 'ARS' | 'USD') => {
    const diff = i.previous === null ? 0 : i.value - i.previous;
    const amount = Money.of(Math.abs(diff) * MILLION, currency).format({ compact: true });
    return `${diff === 0 ? 'Dato' : `${amount} ${diff > 0 ? 'más' : 'menos'} que el dato anterior,`} al ${shortDay(i.date)}`;
  };

  const totals = [
    { label: 'Reservas brutas', indicator: macro.reserves, currency: 'USD' },
    { label: 'Base monetaria', indicator: macro.monetaryBase, currency: 'ARS' },
    { label: 'Depósitos privados en dólares', indicator: macro.privateUsdDeposits, currency: 'USD' },
  ] as const;

  const { publicCash, bankCash, bankAccounts } = macro;
  const parts =
    publicCash && bankCash && bankAccounts
      ? [
          { label: 'Billetes en poder del público', value: publicCash.value, color: 'bg-brand' },
          { label: 'Cuentas de los bancos en el BCRA', value: bankAccounts.value, color: 'bg-brand/50' },
          { label: 'Billetes en los bancos', value: bankCash.value, color: 'bg-brand/20' },
        ]
      : [];
  const base = parts.reduce((sum, p) => sum + p.value, 0);

  return (
    <section aria-labelledby="balance-title" className="app-card-surface overflow-hidden">
      <h2 id="balance-title" className="px-4 sm:px-6 py-4 border-b border-line">
        Balance del BCRA
      </h2>
      <dl className="grid sm:grid-cols-3 gap-px bg-line">
        {totals.map(({ label, indicator, currency }) => {
          // Sin cotización del MEP no se convierte: se muestra la moneda original
          const main = referenceUsdRate > 0 ? displayCurrency : currency;
          const other = main === 'ARS' ? 'USD' : 'ARS';
          return (
            <div key={label} className="bg-card p-4 sm:px-6 sm:py-5">
              <dt className="text-[13px] text-muted">{label}</dt>
              {indicator ? (
                <>
                  <dd className="num mt-1 text-xl font-semibold">{show(indicator.value, currency, main)}</dd>
                  {referenceUsdRate > 0 && (
                    <dd className="num mt-0.5 text-[13px] text-muted">{show(indicator.value, currency, other)}</dd>
                  )}
                  <dd className="num mt-2 text-xs text-faint">{note(indicator, currency)}</dd>
                </>
              ) : (
                <dd className="mt-1 text-base font-medium text-faint">{NO_DATA}</dd>
              )}
            </div>
          );
        })}
      </dl>
      <div className="grid gap-6 lg:grid-cols-2 lg:gap-12 px-4 sm:px-6 py-5 border-t border-line">
        <div>
          <h3 className="text-sm">De qué se compone la base monetaria</h3>
          {parts.length > 0 ? (
            <>
              <div className="mt-3 flex h-2 rounded-full overflow-hidden gap-0.5" aria-hidden>
                {parts.map((p) => (
                  <span key={p.label} className={`${p.color} grow-x`} style={{ width: `${(p.value / base) * 100}%` }} />
                ))}
              </div>
              <dl className="mt-3 space-y-2 text-sm">
                {parts.map((p) => (
                  <div key={p.label} className="flex justify-between gap-4">
                    <dt className="flex items-center gap-2 text-muted">
                      <span className={`h-2.5 w-2.5 rounded-sm shrink-0 ${p.color}`} /> {p.label}
                    </dt>
                    <dd className="num font-semibold whitespace-nowrap">
                      {show(p.value, 'ARS', referenceUsdRate > 0 ? displayCurrency : 'ARS')}
                    </dd>
                  </div>
                ))}
              </dl>
            </>
          ) : (
            <p className="mt-2 text-sm text-faint">{NO_DATA}</p>
          )}
        </div>
        <div>
          <h3 className="text-sm">Tasas que informa el BCRA</h3>
          <p className="mt-0.5 text-xs text-faint">Nominales anuales, en pesos</p>
          <dl className="mt-1 divide-y divide-line text-sm">
            {RATES.map(([key, label]) => {
              const rate = macro.rates[key];
              return (
                <div key={key} className="flex items-baseline justify-between gap-4 py-2">
                  <dt className="text-muted">{label}</dt>
                  <dd className="num whitespace-nowrap">
                    {rate ? (
                      <>
                        <span className="mr-2 text-xs text-faint">al {shortDay(rate.date)}</span>
                        <span className="font-semibold">{fixed(rate.value, 2)}%</span>
                      </>
                    ) : (
                      <span className="text-faint">{NO_DATA}</span>
                    )}
                  </dd>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
    </section>
  );
};
