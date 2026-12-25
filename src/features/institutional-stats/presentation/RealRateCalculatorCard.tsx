import React, { useState } from 'react';
import { fixed } from '@core/utils/format';
import { Card } from '@core/ui/components/Card';
import { Badge } from '@core/ui/components/Badge';

export const RealRateCalculatorCard: React.FC = () => {
  const [tna, setTna] = useState<number>(32.0);
  const [inflationMonthly, setInflationMonthly] = useState<number>(2.2);

  const temMonthly = (tna * 30) / 365;
  const realRateMonthly = ((1 + temMonthly / 100) / (1 + inflationMonthly / 100) - 1) * 100;
  const realRateAnnualized = (Math.pow(1 + realRateMonthly / 100, 12) - 1) * 100;

  return (
    <Card className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2.5">
          <div>
            <h2 className="font-semibold text-base sm:text-lg">
              Simulador de tasa real en pesos (carry trade vs inflación)
            </h2>
            <p className="text-muted text-xs">
              Calcula el rendimiento real positivo en moneda local ajustado por el IPC del INDEC
            </p>
          </div>
        </div>

        <Badge variant={realRateMonthly >= 0 ? 'up' : 'down'}>
          {realRateMonthly >= 0 ? 'Tasa real positiva' : 'Tasa real negativa'}
        </Badge>
      </div>

      {/* Input sliders */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 bg-sunken p-4 sm:p-5 rounded-2xl">
        {/* TNA slider */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="label">
              Tasa nominal anual (TNA)
            </span>
            <span className="num font-semibold text-ink">{fixed(tna, 1)}% TNA</span>
          </div>
          <input
            type="range"
            min="10"
            max="80"
            step="0.5"
            value={tna}
            onChange={(e) => setTna(parseFloat(e.target.value))}
            className="w-full h-2 bg-line rounded-full cursor-pointer transition-all"
          />
          <span className="text-[11px] num text-faint block">
            Rendimiento mensual bruto (TEM): {fixed(temMonthly, 2)}%
          </span>
        </div>

        {/* Inflation IPC slider */}
        <div className="space-y-1.5">
          <div className="flex justify-between items-center text-xs">
            <span className="label">
              Inflación mensual proyectada (IPC)
            </span>
            <span className="num font-semibold text-brand">
              {fixed(inflationMonthly, 1)}% mensual
            </span>
          </div>
          <input
            type="range"
            min="0.5"
            max="15"
            step="0.1"
            value={inflationMonthly}
            onChange={(e) => setInflationMonthly(parseFloat(e.target.value))}
            className="w-full h-2 bg-line rounded-full cursor-pointer transition-all"
          />
          <span className="text-[11px] num text-faint block">
            Inflación anualizada equivalente: {fixed(Math.pow(1 + inflationMonthly / 100, 12) * 100 - 100, 1)}%
          </span>
        </div>
      </div>

      {/* Results grid */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
        <div className="p-4 bg-sunken rounded-2xl transition-all duration-200 min-w-0 overflow-hidden">
          <span className="label block mb-1 truncate">
            Tasa efectiva mensual (TEM)
          </span>
          <span className="text-base sm:text-lg lg:text-xl num font-semibold text-ink block truncate">
            +{fixed(temMonthly, 2)}%
          </span>
          <span className="text-[11px] text-faint block mt-0.5 truncate">Rendimiento nominal</span>
        </div>

        <div className="p-4 bg-up/10 rounded-2xl border border-up/30 transition-all duration-200 min-w-0 overflow-hidden">
          <span className="label text-up font-semibold block mb-1 truncate">
            Tasa real mensual (ex-post)
          </span>
          <span className="text-base sm:text-lg lg:text-xl num font-semibold text-up block truncate">
            {realRateMonthly >= 0 ? `+${fixed(realRateMonthly, 2)}%` : `${fixed(realRateMonthly, 2)}%`}
          </span>
          <span className="text-[11px] text-up block mt-0.5 truncate">Ganancia sobre IPC</span>
        </div>

        <div className="p-4 bg-brand/10 rounded-2xl border border-brand/30 transition-all duration-200 min-w-0 overflow-hidden">
          <span className="label text-brand font-semibold block mb-1 truncate">
            Tasa real anualizada
          </span>
          <span className="text-base sm:text-lg lg:text-xl num font-semibold text-ink block truncate">
            {realRateAnnualized >= 0 ? `+${fixed(realRateAnnualized, 1)}%` : `${fixed(realRateAnnualized, 1)}%`}
          </span>
          <span className="text-[11px] text-brand block mt-0.5 truncate">Retorno real proyectado</span>
        </div>
      </div>
    </Card>
  );
};
