import React, { useState } from 'react';
import { AnimatedNumber } from '@core/ui/components/AnimatedNumber';
import { Card } from '@core/ui/components/Card';
import { Loader } from '@core/ui/components/Loader';
import { LoadError } from '@core/ui/components/LoadError';
import { PageHeader } from '@core/ui/components/PageHeader';
import { Segmented } from '@core/ui/components/Segmented';
import { Column, Table } from '@core/ui/components/Table';
import { TrendIndicator } from '@core/ui/components/TrendIndicator';
import { fixed } from '@core/utils/format';
import { FixedRateLetra, MarketAsset, returnToMaturity, selectLetras } from '../domain/MarketAsset';
import { formatAsOf } from './marketFormat';
import { useMarkets } from './useMarkets';
import { YieldCurveChart } from './YieldCurveChart';

type Metric = 'tem' | 'tna' | 'tea';

const METRICS = [
  { id: 'tem', label: 'TEM' },
  { id: 'tna', label: 'TNA' },
  { id: 'tea', label: 'TEA' },
] as const satisfies readonly { id: Metric; label: string }[];

const METRIC_NAMES: Readonly<Record<Metric, string>> = {
  tem: 'Tasa efectiva mensual',
  tna: 'Tasa nominal anual',
  tea: 'Tasa efectiva anual',
};

const pesos = (n: number) => `$ ${fixed(n, 0)}`;

const COLUMNS: Column<FixedRateLetra>[] = [
  {
    header: 'Letra',
    accessor: (l) => (
      <>
        <span className="block text-sm font-semibold">{l.ticker}</span>
        <span className="block whitespace-nowrap text-xs text-muted">{l.name}</span>
      </>
    ),
    rawAccessor: (l) => l.ticker,
  },
  { header: 'Vence', accessor: (l) => l.maturityDate, align: 'right' },
  { header: 'Días', accessor: (l) => l.daysToMaturity, align: 'right' },
  { header: 'Precio', accessor: (l) => `$ ${fixed(l.price, 2)}`, rawAccessor: (l) => l.price, align: 'right' },
  {
    header: 'Día',
    accessor: (l) => (l.variation24h === null ? 'Sin datos' : <TrendIndicator value={l.variation24h} />),
    rawAccessor: (l) => l.variation24h,
    align: 'right',
  },
  { header: 'TEM', accessor: (l) => `${fixed(l.tem, 2)}%`, rawAccessor: (l) => l.tem, align: 'right' },
  { header: 'TNA', accessor: (l) => `${fixed(l.tna, 2)}%`, rawAccessor: (l) => l.tna, align: 'right' },
  { header: 'TEA', accessor: (l) => `${fixed(l.tea, 2)}%`, rawAccessor: (l) => l.tea, align: 'right' },
  {
    header: 'Hasta el vencimiento',
    accessor: (l) => `${fixed(returnToMaturity(l), 2)}%`,
    rawAccessor: (l) => Number(returnToMaturity(l).toFixed(2)),
    align: 'right',
  },
];

/** Curva, simulador y tabla de las Lecaps y Boncaps vigentes. */
export const LecapsPanel: React.FC<{ assets: readonly MarketAsset[] }> = ({ assets }) => {
  const letras = selectLetras(assets);
  const [metric, setMetric] = useState<Metric>('tem');
  const [selectedId, setSelectedId] = useState('');
  const [amount, setAmount] = useState(1_000_000);

  if (letras.length === 0) {
    return (
      <p className="py-10 text-center text-sm text-muted">
        ArgentinaDatos no respondió, así que no hay tasas para mostrar. Se vuelve a intentar cada minuto.
      </p>
    );
  }

  const selected = letras.find((l) => l.ticker === selectedId) ?? letras[Math.floor(letras.length / 2)];
  const yieldPercent = returnToMaturity(selected);

  return (
    <div className="space-y-6">
      <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2>Rendimiento según el plazo</h2>
              <p className="text-[13px] text-muted">{METRIC_NAMES[metric]}. Tocá un punto para simularlo.</p>
            </div>
            <Segmented options={METRICS} value={metric} onChange={setMetric} label="Tasa" />
          </div>
          <YieldCurveChart
            key={metric}
            series={[
              {
                name: 'Lecaps y Boncaps',
                tone: 'brand',
                points: letras.map((l) => ({ id: l.ticker, x: l.daysToMaturity, y: l[metric] })),
              },
            ]}
            xLabel="Días hasta el vencimiento"
            formatX={(v) => fixed(v, 0)}
            selectedId={selected.ticker}
            onSelect={setSelectedId}
            ariaLabel="Curva de Lecaps y Boncaps"
          />
        </div>

        <div className="rounded-xl bg-sunken p-4 sm:p-5">
          <h3>Simular {selected.ticker}</h3>
          <p className="text-[13px] text-muted">
            {selected.name}, vence el {selected.maturityDate}
          </p>
          <label htmlFor="lecap-amount" className="label mt-4 block">
            Pesos a invertir
          </label>
          <input
            id="lecap-amount"
            type="number"
            inputMode="numeric"
            min="0"
            value={amount || ''}
            onChange={(e) => setAmount(Math.max(0, Number(e.target.value) || 0))}
            className="app-input-control num mt-1 h-11 text-base font-semibold"
          />
          <dl className="mt-4">
            <dt className="label">Cobrás al vencimiento</dt>
            <dd className="text-2xl font-semibold">
              <AnimatedNumber value={amount * (1 + yieldPercent / 100)} format={pesos} />
            </dd>
            <dd className="num mt-1 text-[13px] text-muted">
              {pesos((amount * yieldPercent) / 100)} de ganancia ({fixed(yieldPercent, 2)}% en {selected.daysToMaturity} días)
            </dd>
          </dl>
          <p className="mt-4 text-xs text-faint">No incluye la comisión del bróker.</p>
        </div>
      </div>

      <Table
        title="Letras vigentes"
        exportable="lecaps_y_boncaps"
        columns={COLUMNS}
        data={letras}
        keyExtractor={(l) => l.ticker}
        onRowClick={(l) => setSelectedId(l.ticker)}
      />
      <p className="num text-[13px] text-muted">
        Precios y tasas de {selected.source}, actualizados: {formatAsOf(selected.asOf)}.
      </p>
    </div>
  );
};

export const LecapsCurveView: React.FC = () => {
  const { data, hasFailed, retry } = useMarkets();
  const letras = data ? selectLetras(data.assets) : [];
  const tems = letras.map((l) => l.tem);

  if (!data) {
    return hasFailed ? (
      <LoadError
        title="No pudimos traer las tasas"
        detail="El servidor no respondió. Si estuvo un rato sin uso, puede tardar un minuto en despertarse."
        onRetry={retry}
      />
    ) : (
      <Loader label="Buscando las tasas de Lecaps y Boncaps" />
    );
  }

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title={
          tems.length > 0
            ? `Las Lecaps rinden entre ${fixed(Math.min(...tems), 2)}% y ${fixed(Math.max(...tems), 2)}% por mes`
            : 'Lecaps y Boncaps'
        }
        subtitle="Letras y bonos del Tesoro en pesos a tasa fija, ordenados según cuánto falta para que venzan."
      />
      <Card>
        <LecapsPanel assets={data.assets} />
      </Card>
    </div>
  );
};
