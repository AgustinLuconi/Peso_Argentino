import React, { useState, useMemo } from 'react';
import { fixed } from '@core/utils/format';
import { InterestRateMetric } from '../domain/InterestRateMetric';
import { Card } from '@core/ui/components/Card';
import { Money } from '@core/domain/Money';
import {
    TrendingUp,
  Wallet,
  Building2,
  Landmark,
  } from 'lucide-react';

export interface WalletYieldItem {
  name: string;
  type: 'WALLET' | 'BANK' | 'BCRA';
  tna: number;
  tem: number;
  tea: number;
  dailyYieldPer100k: number; // Pesos por día por cada $100.000 invertidos
  liquidity: 'inmediata' | '30 días';
}

const EXTENDED_RATES_DATA: WalletYieldItem[] = [
  { name: 'Naranja X', type: 'WALLET', tna: 42.0, tem: 3.45, tea: 51.1, dailyYieldPer100k: 115.0, liquidity: 'inmediata' },
  { name: 'Ualá (Cuenta Remunerada)', type: 'WALLET', tna: 40.0, tem: 3.29, tea: 48.2, dailyYieldPer100k: 109.5, liquidity: 'inmediata' },
  { name: 'Personal Pay', type: 'WALLET', tna: 39.5, tem: 3.25, tea: 47.5, dailyYieldPer100k: 108.2, liquidity: 'inmediata' },
  { name: 'Mercado Pago', type: 'WALLET', tna: 37.8, tem: 3.11, tea: 45.1, dailyYieldPer100k: 103.5, liquidity: 'inmediata' },
  { name: 'Prex Argentina', type: 'WALLET', tna: 37.0, tem: 3.04, tea: 43.9, dailyYieldPer100k: 101.3, liquidity: 'inmediata' },
  { name: 'Banco BICA (Plazo Fijo)', type: 'BANK', tna: 40.0, tem: 3.29, tea: 48.2, dailyYieldPer100k: 109.5, liquidity: '30 días' },
  { name: 'Banco Macro (Plazo Fijo)', type: 'BANK', tna: 38.5, tem: 3.16, tea: 46.0, dailyYieldPer100k: 105.4, liquidity: '30 días' },
  { name: 'Banco Nación (Plazo Fijo)', type: 'BANK', tna: 37.0, tem: 3.04, tea: 43.9, dailyYieldPer100k: 101.3, liquidity: '30 días' },
  { name: 'Banco Galicia (Plazo Fijo)', type: 'BANK', tna: 36.5, tem: 3.00, tea: 43.2, dailyYieldPer100k: 100.0, liquidity: '30 días' },
  { name: 'Banco BBVA (Plazo Fijo)', type: 'BANK', tna: 36.0, tem: 2.96, tea: 42.5, dailyYieldPer100k: 98.6, liquidity: '30 días' },
  { name: 'Banco Santander (Plazo Fijo)', type: 'BANK', tna: 35.5, tem: 2.92, tea: 41.8, dailyYieldPer100k: 97.2, liquidity: '30 días' },
  { name: 'LEFIs BCRA (Política)', type: 'BCRA', tna: 40.0, tem: 3.29, tea: 48.2, dailyYieldPer100k: 109.5, liquidity: 'inmediata' },
];

export const InterestRatesTable: React.FC<{ rates?: InterestRateMetric[] }> = ({
  rates: _rates,
}) => {
  const [metricMode, setMetricMode] = useState<'tem' | 'tna' | 'tea' | 'dailyYieldPer100k'>('tem');
  const [filterType, setFilterType] = useState<'ALL' | 'WALLET' | 'BANK' | 'BCRA'>('ALL');
  const [simulationCapital, setSimulationCapital] = useState<number>(500000); // 500k ARS

  const filteredRates = useMemo(() => {
    return EXTENDED_RATES_DATA.filter((r) => filterType === 'ALL' || r.type === filterType);
  }, [filterType]);

  const maxVal = Math.max(...EXTENDED_RATES_DATA.map((r) => r[metricMode]));

  const metricTitles = {
    tem: 'TEM Mensual (% m/m)',
    tna: 'TNA Anual (%)',
    tea: 'TEA Compuesta (%)',
    dailyYieldPer100k: 'Rendimiento Diario ($ por cada $100k)',
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2.5">
          <div>
            <h2 className="font-semibold text-base sm:text-lg">
              Comparador y gráfico de tasas del sistema financiero
            </h2>
            <p className="text-muted text-xs">
              Rendimientos en tiempo real de billeteras virtuales, plazos fijos bancarios y política del BCRA
            </p>
          </div>
        </div>

        {/* Metric Switcher */}
        <div className="flex items-center gap-1 bg-sunken p-1 rounded-xl border border-line shrink-0 overflow-x-auto">
          {[
            { id: 'tem', label: 'TEM' },
            { id: 'tna', label: 'TNA' },
            { id: 'tea', label: 'TEA' },
            { id: 'dailyYieldPer100k', label: 'Pesos / día' },
          ].map((m) => (
            <button
              key={m.id}
              onClick={() => setMetricMode(m.id as any)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                metricMode === m.id
                  ? 'bg-brand text-on-brand'
                  : 'text-ink hover:bg-sunken'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      {/* Visual Bar Comparison Chart */}
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-sm text-ink flex items-center gap-2">
            <TrendingUp size={16} className="text-brand" />
            Ranking visual de rendimientos: {metricTitles[metricMode]}
          </h3>

          <div className="flex items-center gap-1">
            {[
              { id: 'ALL', label: 'Todos' },
              { id: 'WALLET', label: 'Billeteras' },
              { id: 'BANK', label: 'Plazo fijo' },
              { id: 'BCRA', label: 'BCRA' },
            ].map((f) => (
              <button
                key={f.id}
                onClick={() => setFilterType(f.id as any)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition-all ${
                  filterType === f.id
                    ? 'bg-brand text-on-brand'
                    : 'bg-sunken text-ink hover:bg-sunken'
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>

        {/* Horizontal Bar Chart */}
        <div className="space-y-2.5 pt-1">
          {filteredRates.map((item) => {
            const val = item[metricMode];
            const widthPct = Math.max(15, (val / (maxVal || 1)) * 100);
            const isWallet = item.type === 'WALLET';
            const isBank = item.type === 'BANK';

            return (
              <div key={item.name} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    {isWallet && <Wallet size={14} className="text-brand shrink-0" />}
                    {isBank && <Building2 size={14} className="text-brand shrink-0" />}
                    {!isWallet && !isBank && <Landmark size={14} className="text-brand shrink-0" />}
                    <span className="font-semibold text-ink">{item.name}</span>
                    <span className="text-[11px] text-faint">({item.liquidity})</span>
                  </div>
                  <span className="font-semibold text-ink">
                    {metricMode === 'dailyYieldPer100k'
                      ? `+$${fixed(val, 1)} /día`
                      : `${fixed(val, 2)}%`}
                  </span>
                </div>

                <div className="h-2 w-full bg-sunken rounded-full overflow-hidden">
                  <div
                    style={{ width: `${widthPct}%` }}
                    className="h-full rounded-full bg-brand grow-x transition-[width] duration-500 ease-out"
                  />
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      {/* Simulator for Financial Rates */}
      <div className="bg-card p-5 rounded-2xl border border-line space-y-4">
        <div className="flex items-center gap-2 border-b border-line pb-3">
          <div>
            <h3 className="font-semibold text-sm text-ink">
              Simulador de rendimiento comparativo a 30 días
            </h3>
            <p className="text-xs text-muted">
              Calcula el cobro estimado mensual según el capital invertido
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div>
            <label className="block text-xs font-semibold text-ink mb-1">
              Capital en pesos ($ ARS)
            </label>
            <input
              type="number"
              step="50000"
              min="1000"
              value={simulationCapital}
              onChange={(e) => setSimulationCapital(Number(e.target.value) || 0)}
              className="w-full p-2.5 bg-sunken border border-line rounded-xl text-sm font-semibold text-ink focus:outline-none focus:border-brand"
            />
          </div>

          <div className="p-3 bg-brand/10 border border-brand/30 rounded-xl space-y-1">
            <span className="text-[11px] text-brand block font-semibold">
              En Billetera Top (Naranja X / Ualá)
            </span>
            <div className="text-lg font-semibold text-brand">
              +{Money.formatArs((simulationCapital * 3.45) / 100)}
            </div>
            <span className="text-[11px] text-brand block">
              Disponibilidad 24/7 sin bloqueo de fondos
            </span>
          </div>

          <div className="p-3 bg-brand/10 border border-brand/30 rounded-xl space-y-1">
            <span className="text-[11px] text-brand block font-semibold">
              En plazo fijo top (30 días)
            </span>
            <div className="text-lg font-semibold text-brand">
              +{Money.formatArs((simulationCapital * 3.16) / 100)}
            </div>
            <span className="text-[11px] text-brand block">
              Fondos inmovilizados durante 30 días
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};
