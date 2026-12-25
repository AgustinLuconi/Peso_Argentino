import React, { useState, useMemo } from 'react';
import { fixed } from '@core/utils/format';
import { BondDetail } from '../domain/BondDetail';
import { YieldCalculationEngine } from '../domain/YieldCalculationEngine';
import { CashFlowWaterfallChart } from './CashFlowWaterfallChart';
import { Card } from '@core/ui/components/Card';
import { Button } from '@core/ui/components/Button';
import { Badge } from '@core/ui/components/Badge';
import { Copy, Check } from 'lucide-react';

export const InteractiveYieldCalculator: React.FC<{ bond: BondDetail }> = ({
  bond,
}) => {
  const [currency, setCurrency] = useState<'USD' | 'ARS'>('USD');
  const [amountInput, setAmountInput] = useState<number>(5000);
  const [copied, setCopied] = useState(false);

  const simulation = useMemo(() => {
    return YieldCalculationEngine.simulateInvestment(
      bond,
      amountInput || 0,
      currency
    );
  }, [bond, amountInput, currency]);

  const presetAmounts =
    currency === 'USD'
      ? [1000, 2500, 5000, 10000, 25000]
      : [500000, 1000000, 2500000, 5000000, 10000000];

  const handleCopySummary = () => {
    const text = `Simulación ${bond.ticker} (${bond.name}):
- Inversión: ${currency === 'USD' ? 'US$' : '$'} ${amountInput.toLocaleString('es-AR')}
- Títulos comprados: ${simulation.nominalBondsPurchased.toLocaleString('es-AR')} V.N.
- Costo USD: US$ ${fixed(simulation.totalCostUsd, 2)}
- Cobro Proyectado: US$ ${fixed(simulation.totalCashFlowToCollectUsd, 2)}
- Ganancia Neta USD: +US$ ${fixed(simulation.netProfitUsd, 2)} (+${fixed(simulation.totalRoiPercentage, 1)}% ROI)
- TIR: ${bond.tir.format()} | Paridad: ${bond.parity.format()}`;

    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const sliderMax = currency === 'USD' ? 50000 : 20000000;
  const sliderStep = currency === 'USD' ? 250 : 100000;

  return (
    <Card className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-line pb-3">
        <div className="flex items-center gap-2.5">
          <div>
            <h3 className="font-semibold text-base sm:text-lg text-ink">
              Calculadora interactiva de rendimiento y flujo de fondos
            </h3>
            <p className="text-muted text-xs">
              Simula tu retorno en dólares cobrando todos los cupones y amortizaciones hasta el {bond.maturityDate}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleCopySummary}
            icon={copied ? <Check size={13} className="text-up" /> : <Copy size={13} />}
          >
            {copied ? 'Copiado' : 'Copiar Resumen'}
          </Button>
          <Badge variant="up">
            TIR {bond.tir.format({ showSign: false })}
          </Badge>
        </div>
      </div>

      {/* Input Controls */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 bg-sunken p-4 sm:p-5 rounded-2xl">
        {/* Currency Switcher */}
        <div className="space-y-1.5">
          <label className="label block">
            Moneda de inversión
          </label>
          <div className="grid grid-cols-2 gap-2">
            <button
              onClick={() => {
                setCurrency('USD');
                setAmountInput(5000);
              }}
              className={`py-2 text-xs font-semibold rounded-xl border transition-all duration-200 ${
                currency === 'USD'
                  ? 'bg-brand text-on-brand border-ink'
                  : 'bg-card text-ink hover:bg-sunken border-line'
              }`}
            >
              Dólares (US$)
            </button>
            <button
              onClick={() => {
                setCurrency('ARS');
                setAmountInput(5000000);
              }}
              className={`py-2 text-xs font-semibold rounded-xl border transition-all duration-200 ${
                currency === 'ARS'
                  ? 'bg-brand text-on-brand border-ink'
                  : 'bg-card text-ink hover:bg-sunken border-line'
              }`}
            >
              Pesos ($ ARS)
            </button>
          </div>
        </div>

        {/* Investment Amount Input y Tactile Slider */}
        <div className="space-y-2 md:col-span-2">
          <div className="flex justify-between items-center">
            <label className="label">
              Monto a invertir ({currency === 'USD' ? 'US$' : '$ ARS'})
            </label>
            <span className="text-xs num font-semibold text-ink">
              {currency === 'USD'
                ? `US$ ${amountInput.toLocaleString('es-AR')}`
                : `$ ${amountInput.toLocaleString('es-AR')}`}
            </span>
          </div>

          <div className="relative">
            <span className="absolute left-3.5 top-2.5 text-xs font-semibold text-faint">
              {currency === 'USD' ? 'US$' : '$'}
            </span>
            <input
              type="number"
              min="1"
              value={amountInput}
              onChange={(e) => setAmountInput(parseFloat(e.target.value) || 0)}
              className="w-full pl-10 pr-3 py-2 text-sm num bg-card border border-line rounded-xl focus:outline-none focus:border-brand transition-all"
            />
          </div>

          {/* Tactile Range Slider */}
          <input
            type="range"
            min={currency === 'USD' ? 100 : 100000}
            max={sliderMax}
            step={sliderStep}
            value={amountInput}
            onChange={(e) => setAmountInput(parseFloat(e.target.value))}
            className="w-full h-2 bg-line rounded-full cursor-pointer transition-all"
          />

          {/* Quick Presets */}
          <div className="flex items-center gap-1.5 pt-0.5 flex-wrap">
            <span className="label text-[11px]">Montos rápidos:</span>
            {presetAmounts.map((p) => (
              <button
                key={p}
                onClick={() => setAmountInput(p)}
                className={`text-[11px] num px-2.5 py-1 rounded-xl border transition-all ${
                  amountInput === p
                    ? 'bg-brand text-on-brand font-semibold border-brand'
                    : 'bg-card border-line text-ink font-semibold hover:border-brand'
                }`}
              >
                {currency === 'USD'
                  ? `US$ ${p.toLocaleString('es-AR')}`
                  : `$ ${fixed(p / 1000000, 1)}M`}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Projection Results Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4">
        <div className="p-4 bg-sunken rounded-2xl transition-all duration-200 min-w-0 overflow-hidden">
          <span className="label block mb-1 truncate">
            Nominales comprados (V.N.)
          </span>
          <span className="text-base sm:text-lg lg:text-xl num font-semibold text-ink block truncate">
            {simulation.nominalBondsPurchased.toLocaleString('es-AR')}
          </span>
          <span className="text-[11px] text-faint block mt-0.5 truncate">Títulos en cartera</span>
        </div>

        <div className="p-4 bg-sunken rounded-2xl transition-all duration-200 min-w-0 overflow-hidden">
          <span className="label block mb-1 truncate">
            Costo efectivo USD
          </span>
          <span className="text-base sm:text-lg lg:text-xl num font-semibold text-ink block truncate">
            US$ {simulation.totalCostUsd.toLocaleString('es-AR', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[11px] text-faint block mt-0.5 truncate">Capital invertido</span>
        </div>

        <div className="p-4 bg-brand/10 rounded-2xl border border-brand/30 transition-all duration-200 min-w-0 overflow-hidden">
          <span className="label text-brand font-semibold block mb-1 truncate">
            Cobro total proyectado
          </span>
          <span className="text-base sm:text-lg lg:text-xl num font-semibold text-ink block truncate">
            US$ {simulation.totalCashFlowToCollectUsd.toLocaleString('es-AR', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[11px] text-brand block mt-0.5 truncate">Cupones + amortización</span>
        </div>

        <div className="p-4 bg-up/10 rounded-2xl border border-up/30 transition-all duration-200 min-w-0 overflow-hidden">
          <span className="label text-up font-semibold block mb-1 truncate">
            Ganancia neta en USD
          </span>
          <span className="text-base sm:text-lg lg:text-xl num font-semibold text-up block truncate">
            +US$ {simulation.netProfitUsd.toLocaleString('es-AR', { maximumFractionDigits: 2 })}
          </span>
          <span className="text-[11px] text-up block mt-0.5 truncate">
            Retorno: +{fixed(simulation.totalRoiPercentage, 1)}% total
          </span>
        </div>
      </div>

      {/* Cash Flow Waterfall Graphic Chart */}
      <CashFlowWaterfallChart
        cashFlows={bond.cashFlows}
        nominalBonds={simulation.nominalBondsPurchased}
      />
    </Card>
  );
};
