import React, { useState } from 'react';
import { clsx } from 'clsx';
import { MacroOverview, monthName, shortDay } from '@core/domain/MacroOverview';
import { AnimatedNumber } from '@core/ui/components/AnimatedNumber';
import { Card } from '@core/ui/components/Card';
import { LoadError } from '@core/ui/components/LoadError';
import { Loader } from '@core/ui/components/Loader';
import { fixed } from '@core/utils/format';
import { selectLetras } from '@features/markets/domain/MarketAsset';
import { useMarkets } from '@features/markets/presentation/useMarkets';
import { simulateCarry } from '../domain/carryTrade';

const pesos = (n: number) => `$ ${fixed(n, 0)}`;
const signed = (n: number, decimals: number) => `${n < 0 ? '−' : '+'}${fixed(Math.abs(n), decimals)}%`;
const tone = (n: number) => (n < 0 ? 'text-down' : 'text-up');

const Field: React.FC<{ id: string; label: string; hint: string; children: React.ReactNode }> = ({ id, label, hint, children }) => (
  <div>
    <label htmlFor={id} className="label">
      {label}
    </label>
    <div className="mt-1">{children}</div>
    <p className="num mt-1 text-xs text-faint">{hint}</p>
  </div>
);

export interface CarryTradeSimulatorProps {
  readonly macro: MacroOverview;
  /** Dólar MEP de ahora. */
  readonly dollar: number;
}

/** Cuánto deja una Lecap hasta su vencimiento, en pesos y en dólares, frente a un plazo fijo. */
export const CarryTradeSimulator: React.FC<CarryTradeSimulatorProps> = ({ macro, dollar }) => {
  const { data, hasFailed, retry } = useMarkets();
  const [amount, setAmount] = useState(1_000_000);
  const [ticker, setTicker] = useState('');
  // `null` mientras la persona no cambia el valor: se usa el dato real
  const [termTna, setTermTna] = useState<number | null>(null);
  const [inflation, setInflation] = useState<number | null>(null);
  const [exitDollar, setExitDollar] = useState<number | null>(null);

  const letras = data ? selectLetras(data.assets) : [];
  const deposits = macro.rates.deposits30;
  const lastInflation = macro.monthlyInflation;

  const heading = (
    <>
      <h2>¿Conviene una Lecap?</h2>
      <p className="mt-0.5 text-[13px] text-muted">
        Vendés dólares, invertís los pesos y volvés a comprar al vencimiento. Es lo que se llama carry trade.
      </p>
    </>
  );

  if (letras.length === 0) {
    return (
      <Card>
        {heading}
        {!data && !hasFailed ? (
          <Loader label="Buscando las tasas de las Lecaps" />
        ) : (
          <LoadError
            title="No hay tasas de Lecaps"
            detail="Sin una tasa real no podemos hacer la cuenta. Probá de nuevo en un minuto."
            onRetry={retry}
          />
        )}
      </Card>
    );
  }

  const letra =
    letras.find((l) => l.ticker === ticker) ??
    letras.reduce((best, l) => (Math.abs(l.daysToMaturity - 90) < Math.abs(best.daysToMaturity - 90) ? l : best));
  const tna = termTna ?? deposits?.value ?? 0;
  const monthlyInflation = inflation ?? lastInflation?.value ?? 0;
  const exit = exitDollar ?? dollar;
  const result = simulateCarry({
    amount,
    days: letra.daysToMaturity,
    lecapTea: letra.tea,
    termTna: tna,
    monthlyInflation,
    entryDollar: dollar,
    exitDollar: exit || dollar,
  });
  const difference = result.lecapFinal - result.termFinal;

  const numberInput = (id: string, value: number, onChange: (n: number) => void, step: string) => (
    <input
      id={id}
      type="number"
      inputMode="decimal"
      min="0"
      step={step}
      value={value ? Number(value.toFixed(2)) : ''}
      onChange={(e) => onChange(Math.max(0, Number(e.target.value) || 0))}
      className="app-input-control num h-11 text-base font-semibold"
    />
  );

  return (
    <Card>
      {heading}
      <div className="mt-5 grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="grid content-start gap-4 sm:grid-cols-2">
          <Field id="carry-amount" label="Pesos a invertir" hint={`US$ ${fixed(result.dollarsIn, 0)} al MEP de hoy`}>
            {numberInput('carry-amount', amount, setAmount, '100000')}
          </Field>
          <Field id="carry-lecap" label="Lecap o Boncap" hint={`Rinde ${fixed(letra.tem, 2)}% por mes`}>
            <select
              id="carry-lecap"
              value={letra.ticker}
              onChange={(e) => setTicker(e.target.value)}
              className="app-input-control h-11 font-semibold"
            >
              {letras.map((l) => (
                <option key={l.ticker} value={l.ticker}>
                  {l.ticker}, {l.daysToMaturity} días
                </option>
              ))}
            </select>
          </Field>
          <Field
            id="carry-term"
            label="Plazo fijo, % anual"
            hint={deposits ? `Promedio del BCRA al ${shortDay(deposits.date)}: ${fixed(deposits.value, 2)}%` : 'El BCRA no respondió: cargala vos'}
          >
            {numberInput('carry-term', tna, setTermTna, '0.5')}
          </Field>
          <Field
            id="carry-inflation"
            label="Inflación por mes, %"
            hint={
              lastInflation
                ? `Dato de ${monthName(lastInflation.date)}: ${fixed(lastInflation.value, 1)}%`
                : 'El BCRA no respondió: cargala vos'
            }
          >
            {numberInput('carry-inflation', monthlyInflation, setInflation, '0.1')}
          </Field>
          <div className="sm:col-span-2">
            <Field
              id="carry-exit"
              label={`Dólar MEP que esperás el ${letra.maturityDate}`}
              hint={`Hoy vale $ ${fixed(dollar, 2)}. Nadie sabe cuánto va a valer: probá varios.`}
            >
              {numberInput('carry-exit', exit, setExitDollar, '10')}
            </Field>
          </div>
        </div>

        <div className="rounded-xl bg-sunken p-4 sm:p-5" aria-live="polite">
          <p className="label">El {letra.maturityDate} cobrás</p>
          <p className="mt-0.5 text-2xl font-semibold sm:text-3xl">
            <AnimatedNumber value={result.lecapFinal} format={pesos} />
          </p>
          <p className="num mt-1 text-[13px] text-muted">
            {fixed(result.lecapYield, 2)}% en {letra.daysToMaturity} días, {pesos(Math.abs(difference))}{' '}
            {difference >= 0 ? 'más' : 'menos'} que en un plazo fijo
          </p>
          <dl className="num mt-4 divide-y divide-line border-t border-line text-sm">
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">Contra la inflación</dt>
              <dd className={clsx('font-semibold', tone(result.realYield))}>{signed(result.realYield, 2)}</dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">En dólares, con el MEP a $ {fixed(exit || dollar, 0)}</dt>
              <dd className={clsx('font-semibold', tone(result.dollarYield))}>
                US$ {fixed(result.dollarsOut, 0)} ({signed(result.dollarYield, 2)})
              </dd>
            </div>
            <div className="flex justify-between gap-4 py-2.5">
              <dt className="text-muted">Perdés dólares si el MEP supera</dt>
              <dd className="font-semibold whitespace-nowrap">$ {fixed(result.breakEvenDollar, 2)}</dd>
            </div>
          </dl>
          <p className="mt-3 text-xs text-faint">No incluye comisiones. El plazo fijo se calcula renovándolo cada 30 días.</p>
        </div>
      </div>
    </Card>
  );
};
