import React, { useState } from 'react';
import { decimal, fixed } from '@core/utils/format';
import { Card } from '@core/ui/components/Card';
import { Badge } from '@core/ui/components/Badge';
import {
    TrendingUp,
  Zap,
  RotateCcw,
} from 'lucide-react';
import { useApp } from '@app/providers/AppContext';

export const CarryTradeSimulator: React.FC = () => {
  const { referenceUsdRate } = useApp();

  // Estados del simulador
  const [initialCapital, setInitialCapital] = useState<number>(5000000); // $5.000.000 por defecto
  const [daysTerm, setDaysTerm] = useState<number>(30); // 30 días
  const [lecapTna, setLecapTna] = useState<number>(43.5); // 43.5% TNA
  const [plazoFijoTna, setPlazoFijoTna] = useState<number>(34.0); // 34.0% TNA
  const monthlyInflation = 2.5; // 2.5% mensual estimada
  const monthlyDevaluation = 1.5; // 1.5% crawl mensual

  // Cálculos matemáticos
  const termMonths = daysTerm / 30;

  // 1. Lecap
  const lecapMonthlyRate = (lecapTna / 12) / 100;
  const lecapTotalRate = Math.pow(1 + lecapMonthlyRate, termMonths) - 1;
  const lecapFinalArs = initialCapital * (1 + lecapTotalRate);
  const lecapProfitArs = lecapFinalArs - initialCapital;

  // 2. Plazo Fijo Tradicional
  const pfMonthlyRate = (plazoFijoTna / 12) / 100;
  const pfTotalRate = Math.pow(1 + pfMonthlyRate, termMonths) - 1;
  const pfFinalArs = initialCapital * (1 + pfTotalRate);
  const pfProfitArs = pfFinalArs - initialCapital;

  // 3. Inflación Acumulada
  const inflationTotalRate = Math.pow(1 + monthlyInflation / 100, termMonths) - 1;
  const inflationArs = initialCapital * inflationTotalRate;

  // 4. Dólar MEP Proyectado y Ganancia en USD (Carry Trade Puro)
  const devalTotalRate = Math.pow(1 + monthlyDevaluation / 100, termMonths) - 1;
  const entryMep = referenceUsdRate > 0 ? referenceUsdRate : 1340;
  const exitMep = entryMep * (1 + devalTotalRate);

  const initialUsd = initialCapital / entryMep;
  const lecapFinalUsd = lecapFinalArs / exitMep;
  const lecapProfitUsd = lecapFinalUsd - initialUsd;
  const lecapYieldUsdPercent = ((lecapFinalUsd - initialUsd) / initialUsd) * 100;

  const presets = [1000000, 3000000, 5000000, 10000000, 25000000];

  return (
    <Card className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-4">
        <div className="flex items-center gap-3">
          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-semibold text-base sm:text-lg text-ink">
                Simulador de rendimiento y carry trade
              </h2>
              <Badge variant="brand">
                En pesos
              </Badge>
            </div>
            <p className="text-muted text-xs mt-0.5">
              Compara el rendimiento neto entre Letras del Tesoro (Lecaps), plazo fijo tradicional y dólar MEP
            </p>
          </div>
        </div>

        <button
          onClick={() => {
            setInitialCapital(5000000);
            setDaysTerm(30);
          }}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-muted bg-sunken hover:bg-sunken border border-line rounded-xl transition-colors shrink-0"
        >
          <RotateCcw size={13} />
          Restablecer
        </button>
      </div>

      {/* Controles Interactivos de Entrada */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Columna Izquierda: Sliders y Parámetros */}
        <div className="lg:col-span-6 space-y-4 bg-sunken p-4 sm:p-5 rounded-2xl">
          {/* Capital Inicial */}
          <div className="space-y-2">
            <div className="flex justify-between items-center">
              <label className="font-semibold text-xs text-ink">
                Capital a invertir:
              </label>
              <span className="num text-sm sm:text-base font-semibold text-brand">
                ${initialCapital.toLocaleString('es-AR')} ARS
                <span className="text-[11px] text-muted ml-1.5 font-normal">
                  (≈ US$ {fixed(initialUsd, 0)})
                </span>
              </span>
            </div>

            <input
              type="range"
              min={100000}
              max={30000000}
              step={100000}
              value={initialCapital}
              onChange={(e) => setInitialCapital(Number(e.target.value))}
              className="w-full h-2 bg-sunken rounded-lg cursor-pointer"
            />

            {/* Presets de Capital */}
            <div className="flex gap-1.5 flex-wrap pt-1">
              {presets.map((preset) => (
                <button
                  key={preset}
                  onClick={() => setInitialCapital(preset)}
                  className={`px-2 py-0.5 text-[11px] num font-semibold rounded-md transition-all ${
                    initialCapital === preset
                      ? 'bg-brand text-on-brand'
                      : 'bg-card text-ink border border-line hover:border-brand'
                  }`}
                >
                  ${fixed(preset / 1000000, 0)}M
                </button>
              ))}
            </div>
          </div>

          {/* Plazo de Inversión */}
          <div className="space-y-2 pt-2 border-t border-line">
            <div className="flex justify-between items-center">
              <label className="font-semibold text-xs text-ink">
                Horizonte temporal:
              </label>
              <span className="num text-xs font-semibold text-ink">
                {daysTerm} Días ({fixed(termMonths, 1)} meses)
              </span>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              {[30, 60, 90, 180].map((term) => (
                <button
                  key={term}
                  onClick={() => setDaysTerm(term)}
                  className={`py-1.5 text-xs num font-semibold rounded-xl transition-all ${
                    daysTerm === term
                      ? 'bg-brand text-on-brand'
                      : 'bg-card text-ink border border-line hover:border-brand'
                  }`}
                >
                  {term} Días
                </button>
              ))}
            </div>
          </div>

          {/* Tasas Estimadas */}
          <div className="grid grid-cols-2 gap-3 pt-2 border-t border-line text-xs">
            <div className="space-y-1">
              <span className="text-[11px] text-muted block font-semibold">
                TNA Lecaps (Tesoro)
              </span>
              <div className="flex items-center gap-1.5 num font-semibold text-ink">
                <input
                  type="number"
                  step="0.5"
                  value={lecapTna}
                  onChange={(e) => setLecapTna(Number(e.target.value))}
                  className="w-16 p-1 bg-card border border-line rounded-lg text-center num font-semibold text-xs"
                />
                <span>%</span>
              </div>
            </div>

            <div className="space-y-1">
              <span className="text-[11px] text-muted block font-semibold">
                TNA plazo fijo
              </span>
              <div className="flex items-center gap-1.5 num font-semibold text-ink">
                <input
                  type="number"
                  step="0.5"
                  value={plazoFijoTna}
                  onChange={(e) => setPlazoFijoTna(Number(e.target.value))}
                  className="w-16 p-1 bg-card border border-line rounded-lg text-center num font-semibold text-xs"
                />
                <span>%</span>
              </div>
            </div>
          </div>
        </div>

        {/* Columna Derecha: Resultados y Ganador del Duelo */}
        <div className="lg:col-span-6 space-y-3.5 flex flex-col justify-between">
          {/* Card Ganadora: LECAPS */}
          <div className="p-4 sm:p-5 bg-brand/10 rounded-2xl border-2 border-brand/30 relative overflow-hidden">
            <div className="absolute -right-4 -top-4 w-20 h-20 bg-brand/10 rounded-full blur-xl pointer-events-none" />

            <div className="flex items-center justify-between">
              <span className="label text-xs text-brand font-semibold flex items-center gap-1">
                <Zap size={14} className="text-brand" /> Estrategia óptima: curva Lecaps
              </span>
              <span className="text-[11px] num font-semibold px-2 py-0.5 bg-brand text-on-brand rounded-full">
                +{fixed(lecapTotalRate * 100, 2)}% TEM
              </span>
            </div>

            <div className="mt-3 flex items-baseline justify-between gap-2 flex-wrap sm:flex-nowrap min-w-0">
              <div className="min-w-0 flex-1">
                <span className="text-xs text-muted block truncate">
                  Capital final obtenido:
                </span>
                <span className="text-lg sm:text-xl xl:text-2xl num font-semibold text-ink block truncate">
                  ${lecapFinalArs.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                </span>
              </div>

              <div className="text-right min-w-0 flex-1">
                <span className="text-xs text-muted block truncate">
                  Ganancia neta en pesos:
                </span>
                <span className="text-base sm:text-lg xl:text-xl num font-semibold text-up block truncate">
                  +${lecapProfitArs.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
                </span>
              </div>
            </div>

            {/* Ganancia en Dólares (Carry Trade) */}
            <div className="mt-3 pt-3 border-t border-up/30 flex items-center justify-between gap-2 text-xs num min-w-0 truncate">
              <span className="text-muted truncate">
                Rendimiento en dólares (USD):
              </span>
              <span className="font-semibold text-brand flex items-center gap-1 shrink-0">
                <TrendingUp size={13} /> +US$ {fixed(lecapProfitUsd, 1)} (+{fixed(lecapYieldUsdPercent, 2)}% en USD)
              </span>
            </div>
          </div>

          {/* Comparativa con Plazo Fijo e Inflación */}
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-sunken rounded-xl space-y-1 min-w-0 overflow-hidden">
              <span className="text-[11px] font-semibold text-muted block truncate">
                Plazo fijo bancario
              </span>
              <span className="text-sm sm:text-base num font-semibold text-ink block truncate">
                ${pfFinalArs.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
              </span>
              <span className="text-[11px] num text-muted block truncate">
                Ganancia: +${pfProfitArs.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
              </span>
            </div>

            <div className="p-3 bg-sunken rounded-xl space-y-1 min-w-0 overflow-hidden">
              <span className="text-[11px] font-semibold text-muted block truncate">
                Inflación proyectada ({decimal(monthlyInflation)}%/m)
              </span>
              <span className="text-sm sm:text-base num font-semibold text-warn block truncate">
                -${inflationArs.toLocaleString('es-AR', { maximumFractionDigits: 0 })}
              </span>
              <span className="text-[11px] num text-brand block font-semibold truncate">
                Tasa real (+{fixed(lecapTotalRate * 100 - inflationTotalRate * 100, 1)}%)
              </span>
            </div>
          </div>
        </div>
      </div>
    </Card>
  );
};
