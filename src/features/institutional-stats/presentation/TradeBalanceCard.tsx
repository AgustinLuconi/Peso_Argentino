import React, { useCallback, useEffect, useState } from 'react';
import { Button } from '@core/ui/components/Button';
import { Card } from '@core/ui/components/Card';
import { fixed } from '@core/utils/format';
import { TradeFlow, TradeSummary } from '../domain/TradeSummary';
import { getTradeSummary } from '../infrastructure/TradeRepository';

const millions = (v: number) => `US$ ${Math.round(v).toLocaleString('es-AR')} M`;
const monthName = (period: string, options: Intl.DateTimeFormatOptions) =>
  new Date(`${period}-15T12:00:00`).toLocaleDateString('es-AR', options);

const Flow: React.FC<{ name: string; flow: TradeFlow; max: number; bar: string }> = ({ name, flow, max, bar }) => (
  <div>
    <dt className="flex items-baseline justify-between gap-3 text-sm">
      {name}
      <span className="num font-semibold">{millions(flow.value)}</span>
    </dt>
    <dd>
      <span className="mt-1.5 block h-2 rounded-full bg-sunken overflow-hidden" aria-hidden>
        <span className={`block h-full rounded-full grow-x ${bar}`} style={{ width: `${(flow.value / max) * 100}%` }} />
      </span>
      {flow.yearChange !== null && (
        <span className="num mt-1 block text-xs text-muted">
          {flow.yearChange >= 0 ? '+' : '−'}
          {fixed(Math.abs(flow.yearChange), 1)}% en un año
        </span>
      )}
    </dd>
  </div>
);

/** Exportaciones menos importaciones del último mes publicado, y el acumulado del año. */
export const TradeBalanceCard: React.FC = () => {
  const [data, setData] = useState<TradeSummary | null>(null);
  const [failed, setFailed] = useState(false);

  const load = useCallback(() => {
    setFailed(false);
    getTradeSummary().then(setData, () => setFailed(true));
  }, []);
  useEffect(load, [load]);

  const month = data?.month;
  const year = data?.yearToDate;

  return (
    <Card className="space-y-5">
      <div>
        <h2>Balanza comercial</h2>
        {data && (
          <p className="mt-0.5 text-[13px] text-muted first-letter:uppercase">
            {monthName(data.period, { month: 'long', year: 'numeric' })}, según el INDEC
          </p>
        )}
      </div>
      {failed && (
        <div role="alert" className="space-y-3 text-sm text-muted">
          <p>No pudimos traer los datos del INDEC.</p>
          <Button size="sm" variant="outline" onClick={load}>
            Reintentar
          </Button>
        </div>
      )}
      {!failed && !data && (
        <p role="status" className="text-sm text-muted">
          Buscando los datos del INDEC…
        </p>
      )}
      {data && month && (
        <>
          <div>
            <p className="label">{month.balance >= 0 ? 'Superávit' : 'Déficit'}</p>
            <p className={`num text-2xl font-semibold ${month.balance >= 0 ? 'text-up' : 'text-down'}`}>
              {millions(Math.abs(month.balance))}
            </p>
          </div>
          <dl className="space-y-4">
            <Flow name="Exportaciones" flow={month.exports} max={Math.max(month.exports.value, month.imports.value)} bar="bg-brand" />
            <Flow name="Importaciones" flow={month.imports} max={Math.max(month.exports.value, month.imports.value)} bar="bg-brand/30" />
          </dl>
          {year && (
            <p className="num border-t border-line pt-4 text-sm leading-relaxed text-muted">
              De enero a {monthName(data.period, { month: 'long' })}, {year.balance >= 0 ? 'superávit' : 'déficit'} de{' '}
              <span className="whitespace-nowrap font-semibold text-ink">{millions(Math.abs(year.balance))}</span>.
            </p>
          )}
          <p className="text-xs leading-relaxed text-muted">
            Se actualiza solo desde Datos Argentina, que publica unas semanas después que el INDEC.{' '}
            <a
              href="https://www.indec.gob.ar/indec/web/Nivel3-Tema-3-2"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-brand hover:underline"
            >
              Ver el último informe
            </a>
          </p>
        </>
      )}
    </Card>
  );
};
