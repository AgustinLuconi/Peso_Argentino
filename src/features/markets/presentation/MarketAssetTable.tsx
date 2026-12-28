import React, { useMemo, useState } from 'react';
import { ArrowDown, ArrowUp, Search } from 'lucide-react';
import { clsx } from 'clsx';
import { FavoriteButton } from '@core/favorites/FavoriteButton';
import { Column, Table } from '@core/ui/components/Table';
import { TrendIndicator } from '@core/ui/components/TrendIndicator';
import { decimal, fixed } from '@core/utils/format';
import { MarketAsset } from '../domain/MarketAsset';
import { formatSource, formatValue, NO_DATA } from './marketFormat';

export interface MarketAssetTableProps {
  readonly assets: readonly MarketAsset[];
  readonly onSelect: (ticker: string) => void;
  /** `bonds`: muestra TIR, paridad y duración en lugar de las variaciones largas. */
  readonly kind?: 'default' | 'bonds';
  readonly exportName: string;
}

type SortKey = 'variation24h' | 'variationMonth' | 'variationYear' | 'tirPercent' | 'ticker';

const SORT_LABELS: Readonly<Record<SortKey, string>> = {
  variation24h: 'Variación del día',
  variationMonth: 'Variación de 30 días',
  variationYear: 'Variación de 1 año',
  tirPercent: 'TIR',
  ticker: 'Nombre',
};

const Missing: React.FC = () => <span className="text-xs text-faint">{NO_DATA}</span>;
const Change: React.FC<{ value: number | null }> = ({ value }) =>
  value === null ? <Missing /> : <TrendIndicator value={value} />;

const YearRange: React.FC<{ asset: MarketAsset }> = ({ asset }) => {
  const { price, high52w, low52w } = asset;
  if (price === null || high52w === null || low52w === null || high52w <= low52w) return <Missing />;
  const position = Math.min(100, Math.max(0, ((price - low52w) / (high52w - low52w)) * 100));
  return (
    <div className="ml-auto w-32">
      <div className="relative h-1.5 rounded-full bg-line">
        <span className="absolute top-1/2 h-3 w-3 -mt-1.5 -ml-1.5 rounded-full border-2 border-card bg-brand" style={{ left: `${position}%` }} />
      </div>
      <div className="mt-1.5 flex justify-between text-[11px] text-muted">
        <span>{decimal(low52w)}</span>
        <span>{decimal(high52w)}</span>
      </div>
    </div>
  );
};

export const MarketAssetTable: React.FC<MarketAssetTableProps> = ({ assets, onSelect, kind = 'default', exportName }) => {
  const [sort, setSort] = useState<{ readonly key: SortKey; readonly descending: boolean }>({
    key: kind === 'bonds' ? 'ticker' : 'variation24h',
    descending: kind !== 'bonds',
  });
  const [query, setQuery] = useState('');

  const rows = useMemo(() => {
    const q = query.toLowerCase().trim();
    const direction = sort.descending ? -1 : 1;
    return assets
      .filter((a) => a.ticker.toLowerCase().includes(q) || a.name.toLowerCase().includes(q))
      .sort((a, b) => {
        if (sort.key === 'ticker') return a.ticker.localeCompare(b.ticker) * direction;
        const [x, y] = [a[sort.key] ?? null, b[sort.key] ?? null];
        // Lo que no tiene dato va siempre al final
        if (x === null || y === null) return Number(x === null) - Number(y === null);
        return (x - y) * direction;
      });
  }, [assets, query, sort]);

  const columns: Column<MarketAsset>[] = [
    {
      header: 'Activo',
      accessor: (a) => (
        <div className="flex items-center gap-1 -ml-2.5 min-w-[9rem] max-w-[17rem]">
          <FavoriteButton kind="assets" id={a.ticker} name={a.ticker} />
          <div className="min-w-0">
            <span className="block text-sm font-semibold">{a.ticker}</span>
            <span className="block text-xs text-muted">{a.name}</span>
          </div>
        </div>
      ),
      rawAccessor: (a) => a.ticker,
    },
    {
      header: 'Último precio',
      accessor: (a) =>
        a.price === null ? (
          <Missing />
        ) : (
          <>
            <span className="block text-sm font-semibold">{formatValue(a, a.price)}</span>
            <span className="block text-[11px] text-faint">{formatSource(a)}</span>
          </>
        ),
      rawAccessor: (a) => a.price,
      align: 'right',
    },
    { header: 'Día', accessor: (a) => <Change value={a.variation24h} />, rawAccessor: (a) => a.variation24h, align: 'right' },
    ...(kind === 'bonds'
      ? ([
          {
            header: 'TIR anual',
            accessor: (a) => (a.tirPercent === undefined ? <Missing /> : `${fixed(a.tirPercent, 2)}%`),
            rawAccessor: (a) => a.tirPercent,
            align: 'right',
          },
          {
            header: 'Paridad',
            accessor: (a) => (a.parityPercent === undefined ? <Missing /> : `${fixed(a.parityPercent, 1)}%`),
            rawAccessor: (a) => a.parityPercent,
            align: 'right',
          },
          {
            header: 'Duración',
            accessor: (a) =>
              a.modifiedDurationYears === undefined ? <Missing /> : `${fixed(a.modifiedDurationYears, 1)} años`,
            rawAccessor: (a) => a.modifiedDurationYears,
            align: 'right',
          },
          { header: 'Vence', accessor: (a) => a.maturityDate ?? '', align: 'right' },
        ] satisfies Column<MarketAsset>[])
      : ([
          { header: '30 días', accessor: (a) => <Change value={a.variationMonth} />, rawAccessor: (a) => a.variationMonth, align: 'right' },
          { header: '1 año', accessor: (a) => <Change value={a.variationYear} />, rawAccessor: (a) => a.variationYear, align: 'right' },
          { header: 'Mínimo y máximo de 1 año', accessor: (a) => <YearRange asset={a} />, align: 'right' },
        ] satisfies Column<MarketAsset>[])),
  ];

  const sortKeys: readonly SortKey[] =
    kind === 'bonds' ? ['ticker', 'tirPercent', 'variation24h'] : ['variation24h', 'variationMonth', 'variationYear', 'ticker'];

  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative w-full sm:max-w-xs">
          <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Filtrar activos"
            placeholder="Filtrar por nombre"
            className="app-input-control h-10 pl-9"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={sort.key}
            aria-label="Ordenar por"
            onChange={(e) => {
              const key = sortKeys.find((k) => k === e.target.value) ?? sortKeys[0];
              setSort({ key, descending: key !== 'ticker' });
            }}
            className="app-input-control h-10"
          >
            {sortKeys.map((k) => (
              <option key={k} value={k}>
                {SORT_LABELS[k]}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setSort((s) => ({ ...s, descending: !s.descending }))}
            aria-label={sort.descending ? 'De mayor a menor' : 'De menor a mayor'}
            className={clsx('h-10 w-10 shrink-0 inline-flex items-center justify-center rounded-lg border border-line text-muted hover:text-brand')}
          >
            {sort.descending ? <ArrowDown size={16} /> : <ArrowUp size={16} />}
          </button>
        </div>
      </div>
      <Table
        title={`${rows.length} activos`}
        exportable={exportName}
        columns={columns}
        data={rows}
        keyExtractor={(a) => a.ticker}
        onRowClick={(a) => onSelect(a.ticker)}
      />
    </div>
  );
};
