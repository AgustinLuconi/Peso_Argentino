import React, { useState, useMemo } from 'react';
import { decimal, fixed } from '@core/utils/format';
import { MarketAsset } from '../domain/MarketAsset';
import { Table, Column } from '@core/ui/components/Table';
import { TrendIndicator } from '@core/ui/components/TrendIndicator';
import { Badge } from '@core/ui/components/Badge';
import { Button } from '@core/ui/components/Button';
import { BarChart2, Search } from 'lucide-react';

export interface MarketAssetTableProps {
  assets: MarketAsset[];
  onSelectAsset?: (asset: MarketAsset) => void;
  onOpenAnalysis?: (ticker: string) => void;
  showBondMetrics?: boolean;
}

type SortField = 'ticker' | 'lastPrice' | 'variation24h' | 'tir' | 'paridad' | 'rsi14';
type SortOrder = 'asc' | 'desc';

export const MarketAssetTable: React.FC<MarketAssetTableProps> = ({
  assets,
  onSelectAsset,
  onOpenAnalysis,
  showBondMetrics = false,
}) => {
  const [sortField, setSortField] = useState<SortField>('variation24h');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [searchQuery, setSearchQuery] = useState('');

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const filteredAssets = useMemo(() => {
    if (!searchQuery.trim()) return assets;
    const q = searchQuery.toLowerCase().trim();
    return assets.filter(
      (a) => a.ticker.toLowerCase().includes(q) || a.name.toLowerCase().includes(q)
    );
  }, [assets, searchQuery]);

  const sortedAssets = useMemo(() => {
    return [...filteredAssets].sort((a, b) => {
      let valA: number | string = 0;
      let valB: number | string = 0;

      switch (sortField) {
        case 'ticker':
          valA = a.ticker;
          valB = b.ticker;
          break;
        case 'lastPrice':
          valA = a.lastPrice.amount;
          valB = b.lastPrice.amount;
          break;
        case 'variation24h':
          valA = a.variation24h.value;
          valB = b.variation24h.value;
          break;
        case 'tir':
          valA = a.tir?.value ?? 0;
          valB = b.tir?.value ?? 0;
          break;
        case 'paridad':
          valA = a.paridad?.value ?? 0;
          valB = b.paridad?.value ?? 0;
          break;
        case 'rsi14':
          valA = a.rsi14 ?? 50;
          valB = b.rsi14 ?? 50;
          break;
      }

      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortOrder === 'asc' ? valA.localeCompare(valB) : valB.localeCompare(valA);
      }
      return sortOrder === 'asc' ? (valA as number) - (valB as number) : (valB as number) - (valA as number);
    });
  }, [filteredAssets, sortField, sortOrder]);

  const columns: Column<MarketAsset>[] = [
    {
      header: 'Especie / ticker',
      accessor: (asset) => (
        <div className="flex flex-col">
          <div className="flex items-center gap-1.5">
            <span className="font-semibold text-xs sm:text-sm text-ink">
              {asset.ticker}
            </span>
            {asset.legislation && (
              <Badge variant={asset.legislation === 'NEW_YORK' ? 'neutral' : 'neutral'} className="text-[11px]">
                {asset.legislation === 'NEW_YORK' ? 'Ley NY' : asset.legislation === 'ARGENTINA' ? 'Ley Arg' : 'Global'}
              </Badge>
            )}
          </div>
          <span className="text-xs text-muted truncate max-w-[220px]">
            {asset.name}
          </span>
        </div>
      ),
      width: '24%',
    },
    {
      header: 'Último precio',
      accessor: (asset) => (
        <span className="num font-semibold text-xs sm:text-sm text-ink">
          {asset.lastPrice.format()}
        </span>
      ),
      align: 'right',
      width: '14%',
    },
    {
      header: 'Var. 24h',
      accessor: (asset) => (
        <TrendIndicator value={asset.variation24h.value} size="sm" />
      ),
      align: 'right',
      width: '12%',
    },
    ...(showBondMetrics
      ? [
          {
            header: 'TIR / rendimiento',
            accessor: (asset: MarketAsset) => (
              <span className="num font-semibold text-xs sm:text-sm text-brand">
                {asset.tir ? `${decimal(asset.tir.value)}%` : asset.tna ? `${decimal(asset.tna)}% TNA` : '-'}
              </span>
            ),
            align: 'right' as const,
            width: '14%',
          },
          {
            header: 'Paridad / duration',
            accessor: (asset: MarketAsset) => (
              <div className="flex flex-col items-end">
                {asset.paridad ? (
                  <Badge variant="brand">
                    {decimal(asset.paridad.value)}% Paridad
                  </Badge>
                ) : asset.tem ? (
                  <span className="text-xs num font-semibold text-brand">
                    {decimal(asset.tem)}% TEM
                  </span>
                ) : (
                  <span className="text-xs text-muted">-</span>
                )}
                {asset.modifiedDurationYears && (
                  <span className="text-[11px] text-muted">
                    Dur: {asset.modifiedDurationYears}a
                  </span>
                )}
              </div>
            ),
            align: 'right' as const,
            width: '14%',
          },
        ]
      : [
          {
            header: 'RSI (14 ruedas)',
            accessor: (asset: MarketAsset) => {
              const rsi = asset.rsi14 ?? 50;
              return (
                <div className="flex flex-col items-end">
                  <span
                    className={`num text-xs font-semibold ${
                      rsi >= 70
                        ? 'text-down'
                        : rsi <= 30
                        ? 'text-up'
                        : 'text-ink'
                    }`}
                  >
                    {rsi}
                  </span>
                  <span className="text-[11px] text-muted">
                    {rsi >= 70 ? 'Sobrecompra' : rsi <= 30 ? 'Sobrevendido' : 'Neutral'}
                  </span>
                </div>
              );
            },
            align: 'right' as const,
            width: '14%',
          },
          {
            header: 'Rango 52 semanas',
            accessor: (asset: MarketAsset) => {
              if (!asset.fiftyTwoWeekHigh || !asset.fiftyTwoWeekLow) {
                return <span className="text-xs text-muted">-</span>;
              }
              const progress = Math.min(
                100,
                Math.max(
                  10,
                  ((asset.lastPrice.amount - asset.fiftyTwoWeekLow) /
                    (asset.fiftyTwoWeekHigh - asset.fiftyTwoWeekLow)) *
                    100
                )
              );
              return (
                <div className="w-24 ml-auto flex flex-col items-end gap-1">
                  <div className="w-full bg-line h-1.5 rounded-full overflow-hidden">
                    <div className="bg-brand h-full rounded-full" style={{ width: `${progress}%` }} />
                  </div>
                  <span className="text-[11px] num text-muted">
                    Min ${fixed(asset.fiftyTwoWeekLow, 0)} - Max ${fixed(asset.fiftyTwoWeekHigh, 0)}
                  </span>
                </div>
              );
            },
            align: 'right' as const,
            width: '14%',
          },
        ]),
    {
      header: 'Acciones',
      accessor: (asset) => (
        <div className="flex items-center justify-end gap-1">
          <Button
            variant="ghost"
            size="sm"
            onClick={(e) => {
              e.stopPropagation();
              if (onOpenAnalysis) {
                onOpenAnalysis(asset.ticker);
              }
            }}
            icon={<BarChart2 size={13} className="text-ink hover:text-brand" />}
            title="Ver análisis cuantitativo y fundamental"
            className="px-2 py-1 h-7 text-xs"
          >
            Análisis
          </Button>
        </div>
      ),
      align: 'right',
      width: '12%',
    },
  ];

  return (
    <div className="space-y-3">
      {/* Search y Quick Sort Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 text-xs text-muted px-1 pb-1">
        {/* Search input */}
        <div className="relative max-w-xs w-full">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-faint" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Filtrar por ticker o nombre..."
            className="w-full pl-8 pr-3 py-1.5 bg-sunken border border-line rounded-xl text-xs text-ink placeholder:text-faint focus:outline-none focus:border-brand transition-colors"
          />
        </div>

        {/* Sort Buttons */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
          <span className="label text-faint shrink-0">Ordenar:</span>
          <button
            onClick={() => handleSort('variation24h')}
            className={`px-2.5 py-1 rounded-xl text-[11px] num font-semibold border shrink-0 transition-all ${
              sortField === 'variation24h'
                ? 'bg-brand text-on-brand border-ink'
                : 'bg-sunken text-ink hover:bg-line border-line'
            }`}
          >
            Mayor var 24h {sortField === 'variation24h' && (sortOrder === 'desc' ? '↓' : '↑')}
          </button>
          <button
            onClick={() => handleSort('lastPrice')}
            className={`px-2.5 py-1 rounded-xl text-[11px] num font-semibold border shrink-0 transition-all ${
              sortField === 'lastPrice'
                ? 'bg-brand text-on-brand border-ink'
                : 'bg-sunken text-ink hover:bg-line border-line'
            }`}
          >
            Precio {sortField === 'lastPrice' && (sortOrder === 'desc' ? '↓' : '↑')}
          </button>
          {showBondMetrics && (
            <button
              onClick={() => handleSort('tir')}
              className={`px-2.5 py-1 rounded-xl text-[11px] num font-semibold border shrink-0 transition-all ${
                sortField === 'tir'
                  ? 'bg-brand text-on-brand border-ink'
                  : 'bg-sunken text-ink hover:bg-line border-line'
              }`}
            >
              Mayor TIR {sortField === 'tir' && (sortOrder === 'desc' ? '↓' : '↑')}
            </button>
          )}
        </div>
      </div>

      <Table
        title="Cotizaciones de Mercado en vivo"
        exportable="cotizaciones_mercado_byma"
        columns={columns}
        data={sortedAssets}
        keyExtractor={(item) => item.ticker}
        onRowClick={(item) => {
          if (onOpenAnalysis) {
            onOpenAnalysis(item.ticker);
          } else if (onSelectAsset) {
            onSelectAsset(item);
          }
        }}
      />
    </div>
  );
};
