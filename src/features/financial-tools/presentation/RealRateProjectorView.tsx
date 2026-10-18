import React, { useState } from 'react';
import {
  Calculator,
  Calendar,
  Layers,
  Award,
} from 'lucide-react';
import { Card } from '@core/ui/components/Card';
import { Badge } from '@core/ui/components/Badge';
import {
  InflationScenario,
  InstrumentInput,
  InvestmentHorizonDays,
} from '../domain/RealRateModels';
import { RealRateProjectorCalculator } from '../application/RealRateProjectorCalculator';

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
        ? 'REM BCRA (2.1% mensual)'
        : selectedScenarioSource === 'indec_ipc'
        ? 'Último IPC INDEC (2.2% mensual)'
        : `Personalizado (${customMonthlyInflation.toFixed(1)}% mensual)`,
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
      name: 'Plazo Fijo Tradicional',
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
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-gold/30 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gold/15 text-gold border border-gold/30 shadow-sm">
            <Calculator size={24} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
              Proyector de Tasa Real & Poder Adquisitivo
              <Badge variant="gold" size="sm">ECUACIÓN DE FISHER</Badge>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Comparativa multidimensional: Plazo Fijo vs Lecaps vs Bonos CER frente a la inflación esperada del REM e INDEC.
            </p>
          </div>
        </div>

        {/* Horizon Selector */}
        <div className="flex items-center gap-1.5 bg-slate-950/70 p-1.5 rounded-xl border border-white/10 self-start md:self-auto">
          <span className="text-xs text-slate-400 pl-2 font-mono flex items-center gap-1">
            <Calendar size={13} /> Plazo:
          </span>
          {([30, 60, 90, 180, 365] as const).map((days) => (
            <button
              key={days}
              onClick={() => setHorizonDays(days)}
              className={`px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                horizonDays === days
                  ? 'bg-gold text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {days}d
            </button>
          ))}
        </div>
      </div>

      {/* Control Panel: Inflation Scenario & Capital */}
      <Card variant="default" className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-surface-container-highest pb-3">
          <div className="flex items-center gap-2">
            <Layers size={18} className="text-gold" />
            <h2 className="font-h2 text-sm sm:text-base">
              Configuración de Escenario Macroeconómico & Tasas
            </h2>
          </div>
          <div className="text-xs text-outline font-mono">
            Inflación activa:{' '}
            <span className="font-bold text-primary">{scenario.monthlyRate.toFixed(1)}% m/m</span> (
            {(Math.pow(1 + scenario.monthlyRate / 100, 12) * 100 - 100).toFixed(1)}% anual)
          </div>
        </div>

        {/* Inflation Scenarios */}
        <div className="space-y-2">
          <span className="font-eyebrow text-xs">Escenario de Inflación Proyectada</span>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <button
              onClick={() => setSelectedScenarioSource('rem_bcra')}
              className={`p-3 rounded-xl border text-left transition-all ${
                selectedScenarioSource === 'rem_bcra'
                  ? 'bg-gold/10 border-gold text-gold shadow-md'
                  : 'bg-surface-container-low border-surface-container-high text-slate-400 hover:border-slate-500'
              }`}
            >
              <div className="font-bold text-xs uppercase">REM BCRA</div>
              <div className="text-lg font-mono font-extrabold mt-0.5">2.1% m/m</div>
              <div className="text-[10px] text-outline">Relevamiento de Mercado Oficial</div>
            </button>

            <button
              onClick={() => setSelectedScenarioSource('indec_ipc')}
              className={`p-3 rounded-xl border text-left transition-all ${
                selectedScenarioSource === 'indec_ipc'
                  ? 'bg-gold/10 border-gold text-gold shadow-md'
                  : 'bg-surface-container-low border-surface-container-high text-slate-400 hover:border-slate-500'
              }`}
            >
              <div className="font-bold text-xs uppercase">Último IPC INDEC</div>
              <div className="text-lg font-mono font-extrabold mt-0.5">2.2% m/m</div>
              <div className="text-[10px] text-outline">Dato oficial publicado</div>
            </button>

            <button
              onClick={() => setSelectedScenarioSource('custom')}
              className={`p-3 rounded-xl border text-left transition-all ${
                selectedScenarioSource === 'custom'
                  ? 'bg-gold/10 border-gold text-gold shadow-md'
                  : 'bg-surface-container-low border-surface-container-high text-slate-400 hover:border-slate-500'
              }`}
            >
              <div className="font-bold text-xs uppercase">Escenario Propio</div>
              <div className="text-lg font-mono font-extrabold mt-0.5">
                {customMonthlyInflation.toFixed(1)}% m/m
              </div>
              <div className="text-[10px] text-outline">Ajustable con slider</div>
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
                className="w-full h-2 bg-surface-container-high rounded-full cursor-pointer transition-all"
              />
            </div>
          )}
        </div>

        {/* Inputs Sliders: Capital and Rates */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-surface-container-low p-4 sm:p-5 rounded-2xl border border-surface-container-high">
          {/* Capital Inicial */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-eyebrow">Capital Inicial (ARS)</span>
              <span className="font-mono-tabular font-bold text-primary">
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
              className="w-full h-2 bg-surface-container-high rounded-full cursor-pointer"
            />
          </div>

          {/* TNA Plazo Fijo */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-eyebrow">Plazo Fijo (TNA)</span>
              <span className="font-mono-tabular font-bold text-primary">{plazoFijoTna.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min="20"
              max="70"
              step="0.5"
              value={plazoFijoTna}
              onChange={(e) => setPlazoFijoTna(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-container-high rounded-full cursor-pointer"
            />
          </div>

          {/* TNA Lecap */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-eyebrow">Lecap Tesoro (TNA)</span>
              <span className="font-mono-tabular font-bold text-primary">{lecapTna.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min="20"
              max="70"
              step="0.5"
              value={lecapTna}
              onChange={(e) => setLecapTna(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-container-high rounded-full cursor-pointer"
            />
          </div>

          {/* Spread CER */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-eyebrow">Spread CER Real</span>
              <span className="font-mono-tabular font-bold text-primary">+{cerSpread.toFixed(1)}%</span>
            </div>
            <input
              type="range"
              min="1.0"
              max="15.0"
              step="0.5"
              value={cerSpread}
              onChange={(e) => setCerSpread(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-container-high rounded-full cursor-pointer"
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
              variant="default"
              accent={isWinner ? 'gold' : undefined}
              className={`p-5 sm:p-6 space-y-4 transition-all duration-200 relative overflow-hidden ${
                isWinner ? 'ring-2 ring-gold shadow-xl' : 'border border-surface-container-high'
              }`}
            >
              {isWinner && (
                <div className="absolute top-0 right-0 bg-gold text-slate-950 px-3 py-1 text-[10px] font-extrabold uppercase tracking-wider rounded-bl-xl shadow-md flex items-center gap-1">
                  <Award size={12} /> Máximo Retorno Real
                </div>
              )}

              <div>
                <h3 className="font-bold text-base sm:text-lg text-primary">{p.name}</h3>
                <span className="text-xs text-outline font-mono">
                  Horizonte: {horizonDays} días ({horizonDays / 30} meses)
                </span>
              </div>

              {/* Capital Proyectado Final */}
              <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container-high space-y-2">
                <div>
                  <span className="font-eyebrow text-[11px] block text-outline">
                    Capital Nominal Final
                  </span>
                  <div className="text-2xl font-extrabold font-mono-tabular text-primary">
                    ${p.projectedNominalCapital.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </div>
                </div>

                <div className="pt-2 border-t border-surface-container-high flex items-center justify-between">
                  <span className="text-xs text-slate-400">Poder Adquisitivo Real:</span>
                  <span
                    className={`font-mono font-bold text-sm ${
                      p.netPurchasingPowerChangePercent >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {p.netPurchasingPowerChangePercent >= 0
                      ? `+${p.netPurchasingPowerChangePercent.toFixed(2)}%`
                      : `${p.netPurchasingPowerChangePercent.toFixed(2)}%`}
                  </span>
                </div>
              </div>

              {/* Metrics Grid */}
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container-high">
                  <span className="text-outline block text-[10px] uppercase font-mono">Tasa Mensual (TEM)</span>
                  <span className="font-bold font-mono-tabular text-primary">
                    +{p.nominalMonthlyTem.toFixed(2)}%
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container-high">
                  <span className="text-outline block text-[10px] uppercase font-mono">Tasa Anual (TEA)</span>
                  <span className="font-bold font-mono-tabular text-primary">
                    +{p.nominalTea.toFixed(1)}%
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container-high">
                  <span className="text-outline block text-[10px] uppercase font-mono">Tasa Real Fisher (m)</span>
                  <span
                    className={`font-bold font-mono-tabular ${
                      isRealPositive ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {isRealPositive ? `+${p.realMonthlyRate.toFixed(2)}%` : `${p.realMonthlyRate.toFixed(2)}%`}
                  </span>
                </div>

                <div className="p-2.5 rounded-lg bg-surface-container-low border border-surface-container-high">
                  <span className="text-outline block text-[10px] uppercase font-mono">Tasa Real Anual</span>
                  <span
                    className={`font-bold font-mono-tabular ${
                      p.realAnnualRate >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {p.realAnnualRate >= 0 ? `+${p.realAnnualRate.toFixed(1)}%` : `${p.realAnnualRate.toFixed(1)}%`}
                  </span>
                </div>
              </div>

              {/* Status Badge */}
              <div className="pt-2">
                <Badge variant={isRealPositive ? 'bullish' : 'bearish'} size="sm" className="w-full justify-center">
                  {isRealPositive ? 'TASA REAL POSITIVA' : 'DEVALUACIÓN DE CAPITAL'}
                </Badge>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
};
