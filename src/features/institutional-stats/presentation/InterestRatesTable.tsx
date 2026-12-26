import React, { useEffect, useState } from 'react';
import { clsx } from 'clsx';
import { shortDay } from '@core/domain/MacroOverview';
import { Button } from '@core/ui/components/Button';
import { Card } from '@core/ui/components/Card';
import { LoadError } from '@core/ui/components/LoadError';
import { Loader } from '@core/ui/components/Loader';
import { Segmented } from '@core/ui/components/Segmented';
import { fixed } from '@core/utils/format';
import { rankSavings, SavingsKind, SavingsOption } from '../domain/savings';
import { getSavingsOptions } from '../infrastructure/SavingsRepository';

type Filter = 'all' | SavingsKind;

const FILTERS = [
  { id: 'all', label: 'Todo' },
  { id: 'account', label: 'Cuentas' },
  { id: 'fund', label: 'Fondos' },
  { id: 'term', label: 'Plazo fijo' },
] as const satisfies readonly { id: Filter; label: string }[];

const KIND_NAMES: Readonly<Record<SavingsKind, string>> = {
  account: 'Cuenta remunerada',
  fund: 'Fondo común',
  term: 'Plazo fijo a 30 días',
};

const VISIBLE = 8;
const pesos = (n: number) => `$ ${fixed(n, 0)}`;

/** Compara cuánto gana un mismo monto en cuentas, fondos y plazos fijos. */
export const InterestRatesTable: React.FC = () => {
  const [options, setOptions] = useState<readonly SavingsOption[] | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [filter, setFilter] = useState<Filter>('all');
  const [amount, setAmount] = useState(500_000);
  const [isExpanded, setIsExpanded] = useState(false);

  useEffect(() => {
    let alive = true;
    setHasFailed(false);
    getSavingsOptions()
      .then((result) => alive && setOptions(result))
      .catch((error) => {
        console.warn('[InterestRatesTable]', error);
        if (alive) setHasFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [attempt]);

  if (!options) {
    return (
      <Card>
        {hasFailed ? (
          <LoadError
            title="No pudimos traer las tasas"
            detail="ArgentinaDatos o el servidor no respondieron. Probá de nuevo en un minuto."
            onRetry={() => setAttempt((n) => n + 1)}
          />
        ) : (
          <Loader label="Buscando las tasas de bancos y billeteras" />
        )}
      </Card>
    );
  }

  const ranked = rankSavings(options, amount).filter((o) => filter === 'all' || o.kind === filter);
  const shown = isExpanded ? ranked : ranked.slice(0, VISIBLE);
  const max = ranked[0]?.gain || 1;
  const latest = options.reduce((day, o) => (o.date && o.date > day ? o.date : day), '');

  return (
    <Card>
      <h2>Dónde rinden más tus pesos</h2>
      <p className="mt-0.5 text-[13px] text-muted">Ganancia en 30 días, con las tasas que informa ArgentinaDatos.</p>

      <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="sm:w-52">
          <label htmlFor="savings-amount" className="label">
            Pesos a guardar
          </label>
          <input
            id="savings-amount"
            type="number"
            inputMode="numeric"
            min="0"
            step="50000"
            value={amount || ''}
            onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
            className="app-input-control num mt-1 h-11 text-base font-semibold"
          />
        </div>
        <Segmented options={FILTERS} value={filter} onChange={setFilter} label="Tipo" />
      </div>

      {shown.length === 0 ? (
        <p role="status" className="py-10 text-center text-sm text-muted">
          No hay datos de este tipo en este momento.
        </p>
      ) : (
        <ol className="mt-4 divide-y divide-line">
          {shown.map((o) => (
            <li key={o.id} className="py-3">
              <div className="flex items-baseline justify-between gap-4">
                <span className="font-semibold">{o.name}</span>
                <span className="num whitespace-nowrap font-semibold">{pesos(o.gain)}</span>
              </div>
              <div className="mt-0.5 flex items-baseline justify-between gap-4 text-xs text-muted">
                <span>
                  {KIND_NAMES[o.kind]}
                  {o.note && `. ${o.note.replace(/\.$/, '')}`}
                  {o.isCapped && o.limit !== null && (
                    <span className="text-warn">. Solo rinden los primeros {pesos(o.limit)}</span>
                  )}
                </span>
                <span className="num whitespace-nowrap">{fixed(o.tna, 2)}% anual</span>
              </div>
              <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-sunken" aria-hidden>
                <span
                  className={clsx('block h-full rounded-full transition-[width] duration-500 ease-out', o.isCapped ? 'bg-brand/40' : 'bg-brand')}
                  style={{ width: `${(o.gain / max) * 100}%` }}
                />
              </span>
            </li>
          ))}
        </ol>
      )}

      {ranked.length > VISIBLE && (
        <Button variant="outline" size="sm" className="mt-3" onClick={() => setIsExpanded((v) => !v)}>
          {isExpanded ? 'Ver menos' : `Ver las ${ranked.length} opciones`}
        </Button>
      )}
      <p className="mt-4 max-w-[75ch] text-[13px] text-muted">
        {latest && `Cuentas y fondos actualizados al ${shortDay(latest)}. `}
        La tasa de los fondos surge de su última suba diaria y no está garantizada. Revisá los requisitos de cada entidad antes
        de decidir.
      </p>
    </Card>
  );
};
