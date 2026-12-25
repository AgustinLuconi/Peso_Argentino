import React, { useState } from 'react';
import { fixed } from '@core/utils/format';
import {
      Layers,
  Award,
} from 'lucide-react';
import { Card } from '@core/ui/components/Card';
import { Segmented } from '@core/ui/components/Segmented';
import { Badge } from '@core/ui/components/Badge';
import {
  InflationScenario,
  InstrumentInput,
  InvestmentHorizonDays,
} from '../domain/RealRateModels';
import { RealRateProjectorCalculator } from '../application/RealRateProjectorCalculator';

const HORIZONS = ([30, 60, 90, 180, 365] as const).map((days) => ({ id: String(days), days, label: `${days} días` }));

export const RealRateProjectorView: React.FC = () => {
  // Escenarios de inflación
  const [selectedScenarioSource, setSelectedScenarioSource] = useState<'rem_bcra' | 'indec_ipc' | 'custom'>('rem_bcra');
  const [customMonthlyInflation, setCustomMonthlyInflation] = useState<number>(2.5);

  // Plazo de inversión y capital
  const [horizonDays, setHorizonDays] = useState<InvestmentHorizonDays>(90);
  const [initialCapital, setInitialCapital] = useState<number>(1000000);

  // Tasas de instrumentos
  const [plazoFijoTna, setPlazoFijoTna] = useState<number>(37.0);
  const [lecapTna, setLecapTna] = useState<number>(39.5);
  const [cerSpread, setCerSpread] = useState<number>(7.0);

  const scenario: InflationScenario = {
    source: selectedScenarioSource,
    label:
      selectedScenarioSource === 'rem_bcra'
        ? 'REM BCRA (2,1% mensual)'
        : selectedScenarioSource === 'indec_ipc'
        ? 'Último IPC INDEC (2,2% mensual)'
        : `Personalizado (${fixed(customMonthlyInflation, 1)}% mensual)`,
    monthlyRate:
      selectedScenarioSource === 'rem_bcra'
        ? 2.1
        : selectedScenarioSource === 'indec_ipc'
        ? 2.2
        : customMonthlyInflation,
  };

  const instruments: readonly InstrumentInput[] = [
    {
      id: 'plazo_fijo',
      name: 'Plazo fijo tradicional',
      tnaOrAnnualRate: plazoFijoTna,
    },
    {
      id: 'lecap',
      name: 'Lecap S15O4 / Boncap',
      tnaOrAnnualRate: lecapTna,
    },
    {
      id: 'bono_cer',
      name: 'Bono CER Indexado (TX26)',
      tnaOrAnnualRate: 0,
      isInflationLinked: true,
      cerExtraSpreadPercent: cerSpread,
    },
  ];

  const projections = RealRateProjectorCalculator.projectInstruments(
    instruments,
    scenario,
    initialCapital,
    horizonDays
  );

  // Encontrar el instrumento con mayor capital real proyectado
  const winningInstrument = [...projections].sort(
    (a, b) => b.projectedRealCapital - a.projectedRealCapital
  )[0];

  return (
    <div className="space-y-6 duration-200">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2>Qué instrumento le gana a la inflación</h2>
          <p className="mt-0.5 text-[13px] text-muted">Plazo fijo, Lecaps y bonos CER contra la inflación esperada</p>
        </div>
        <Segmented options={HORIZONS} value={String(horizonDays)} onChange={(id) => setHorizonDays(HORIZONS.find((h) => h.id === id)?.days ?? 30)} label="Plazo en días" />
      </div>

      {/* Control Panel: Inflation Scenario y Capital */}
      <Card className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
          <div className="flex items-center gap-2">
            <Layers size={18} className="text-brand" />
            <h2 className="font-semibold text-sm sm:text-base">
              Configuración de escenario macroeconómico y tasas
            </h2>
          </div>
          <div className="text-xs text-faint num">
            Inflación activa:{' '}
            <span className="font-semibold text-ink">{fixed(scenario.monthlyRate, 1)}% m/m</span> (
            {fixed(Math.pow(1 + scenario.monthlyRate / 100, 12) * 100 - 100, 1)}% anual)
          </div>
        </div>

        {/* Inflation Scenarios */}
        <div className="space-y-2">
          <span className="label text-xs">Escenario de inflación proyectada</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => setSelectedScenarioSource('rem_bcra')}
              className={`p-3 rounded-xl border text-left transition-all ${
                selectedScenarioSource === 'rem_bcra'
                  ? 'bg-brand/10 border-brand text-brand'
                  : 'bg-sunken border-line text-muted hover:border-line'
              }`}
            >
              <div className="font-semibold text-xs">REM BCRA</div>
              <div className="text-lg num font-semibold mt-0.5">2,1% m/m</div>
              <div className="text-[11px] text-faint">Relevamiento de Mercado oficial</div>
            </button>

            <button
              onClick={() => setSelectedScenarioSource('indec_ipc')}
              className={`p-3 rounded-xl border text-left transition-all ${
                selectedScenarioSource === 'indec_ipc'
                  ? 'bg-brand/10 border-brand text-brand'
                  : 'bg-sunken border-line text-muted hover:border-line'
              }`}
            >
              <div className="font-semibold text-xs">Último IPC INDEC</div>
              <div className="text-lg num font-semibold mt-0.5">2,2% m/m</div>
              <div className="text-[11px] text-faint">Dato oficial publicado</div>
            </button>

            <button
              onClick={() => setSelectedScenarioSource('custom')}
              className={`p-3 rounded-xl border text-left transition-all ${
                selectedScenarioSource === 'custom'
                  ? 'bg-brand/10 border-brand text-brand'
                  : 'bg-sunken border-line text-muted hover:border-line'
              }`}
            >
              <div className="font-semibold text-xs">Escenario propio</div>
              <div className="text-lg num font-semibold mt-0.5">
                {fixed(customMonthlyInflation, 1)}% m/m
              </div>
              <div className="text-[11px] text-faint">Ajustable con slider</div>
            </button>
          </div>

          {selectedScenarioSource === 'custom' && (
            <div className="pt-2">
              <input
                type="range"
                min="0.5"
                max="12.0"
                step="0.1"
                value={customMonthlyInflation}
                onChange={(e) => setCustomMonthlyInflation(parseFloat(e.target.value))}
                className="w-full h-2 bg-line rounded-full cursor-pointer transition-all"
              />
            </div>
          )}
        </div>

        {/* Inputs Sliders: Capital and Rates */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-sunken p-4 sm:p-5 rounded-2xl">
          {/* Capital Inicial */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="label">Capital inicial (ARS)</span>
              <span className="num font-semibold text-ink">
                ${initialCapital.toLocaleString('es-AR')}
              </span>
            </div>
            <input
              type="range"
              min="100000"
              max="20000000"
              step="100000"
              value={initialCapital}
              onChange={(e) => setInitialCapital(parseFloat(e.target.value))}
              className="w-full h-2 bg-line rounded-full cursor-pointer"
            />
          </div>

          {/* TNA Plazo Fijo */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="label">Plazo fijo (TNA)</span>
              <span className="num font-semibold text-ink">{fixed(plazoFijoTna, 1)}%</span>
            </div>
            <input
              type="range"
              min="20"
              max="70"
              step="0.5"
              value={plazoFijoTna}
              onChange={(e) => setPlazoFijoTna(parseFloat(e.target.value))}
              className="w-full h-2 bg-line rounded-full cursor-pointer"
            />
          </div>

          {/* TNA Lecap */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="label">Lecap Tesoro (TNA)</span>
              <span className="num font-semibold text-ink">{fixed(lecapTna, 1)}%</span>
            </div>
            <input
              type="range"
              min="20"
              max="70"
              step="0.5"
              value={lecapTna}
              onChange={(e) => setLecapTna(parseFloat(e.target.value))}
              className="w-full h-2 bg-line rounded-full cursor-pointer"
            />
          </div>

          {/* Spread CER */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="label">Spread CER real</span>
              <span className="num font-semibold text-ink">+{fixed(cerSpread, 1)}%</span>
            </div>
            <input
              type="range"
              min="1.0"
              max="15.0"
              step="0.5"
              value={cerSpread}
              onChange={(e) => setCerSpread(parseFloat(e.target.value))}
              className="w-full h-2 bg-line rounded-full cursor-pointer"
            />
          </div>
        </div>
      </Card>

      {/* 3-Column Instrument Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {projections.map((p) => {
          const isWinner = p.id === winningInstrument?.id;
          const isRealPositive = p.realMonthlyRate >= 0;

          return (
            <Card
              key={p.id}
              className={`p-5 sm:p-6 space-y-4 transition-all duration-200 relative overflow-hidden ${
                isWinner ? 'ring-2 ring-brand' : 'border border-line'
              }`}
            >
              {isWinner && (
                <div className="absolute top-0 right-0 bg-brand text-on-brand px-3 py-1 text-[11px] font-semibold rounded-bl-xl flex items-center gap-1">
                  <Award size={12} /> Máximo retorno real
                </div>
              )}

              <div>
                <h3 className="font-semibold text-base sm:text-lg text-ink">{p.name}</h3>
                <span className="text-xs text-faint num">
                  Horizonte: {horizonDays} días ({horizonDays / 30} meses)
                </span>
              </div>

              {/* Capital Proyectado Final */}
              <div className="p-4 rounded-xl bg-sunken space-y-2">
                <div>
                  <span className="label text-xs block text-faint">
                    Capital nominal final
                  </span>
                  <div className="text-2xl font-semibold num text-ink">
                    ${p.projectedNominalCapital.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </div>
                </div>

                <div className="pt-2 border-t border-line flex items-center justify-between">
                  <span className="text-xs text-muted">Poder adquisitivo real:</span>
                  <span
                    className={`num font-semibold text-sm ${
                      p.netPurchasingPowerChangePercent >= 0 ? 'text-up' : 'text-down'
                    }`}
                  >
                    {p.netPurchasingPowerChangePercent >= 0
                      ? `+${fixed(p.netPurchasingPowerChangePercent, 2)}%`
                      : `${fixed(p.netPurchasingPowerChangePercent, 2)}%`}
                  </span>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-sunken border border-line">
                  <span className="text-faint block text-[11px] num">Tasa mensual (TEM)</span>
                  <span className="font-semibold num text-ink">
                    +{fixed(p.nominalMonthlyTem, 2)}%
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-sunken border border-line">
                  <span className="text-faint block text-[11px] num">Tasa anual (TEA)</span>
                  <span className="font-semibold num text-ink">
                    +{fixed(p.nominalTea, 1)}%
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-sunken border border-line">
                  <span className="text-faint block text-[11px] num">Tasa real Fisher (m)</span>
                  <span
                    className={`font-semibold num ${
                      isRealPositive ? 'text-up' : 'text-down'
                    }`}
                  >
                    {isRealPositive ? `+${fixed(p.realMonthlyRate, 2)}%` : `${fixed(p.realMonthlyRate, 2)}%`}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-sunken border border-line">
                  <span className="text-faint block text-[11px] num">Tasa real anual</span>
                  <span
                    className={`font-semibold num ${
                      p.realAnnualRate >= 0 ? 'text-up' : 'text-down'
                    }`}
                  >
                    {p.realAnnualRate >= 0 ? `+${fixed(p.realAnnualRate, 1)}%` : `${fixed(p.realAnnualRate, 1)}%`}
                  </span>
                </div>
              </div>

              {/* Status Badge */}
              <div className="pt-2">
                <Badge variant={isRealPositive ? 'up' : 'down'} className="w-full justify-center">
                  {isRealPositive ? 'Tasa real positiva' : 'Pierde contra la inflación'}
                </Badge>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
