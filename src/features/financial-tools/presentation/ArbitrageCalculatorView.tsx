import React, { useState } from 'react';
import {
  ArrowRightLeft,
  TrendingUp,
  Coins,
  Building,
} from 'lucide-react';
import { Card } from '@core/ui/components/Card';
import { Badge } from '@core/ui/components/Badge';
import { CurrencyType, CurrencyPricePoint } from '../domain/ArbitrageModels';
import { ArbitrageCalculator } from '../application/ArbitrageCalculator';

export const ArbitrageCalculatorView: React.FC = () => {
  // Cotizaciones de referencia en vivo
  const [prices] = useState<readonly CurrencyPricePoint[]>([
    { code: 'oficial', label: 'Oficial Mayorista', buyPrice: 1063.5, sellPrice: 1065.0 },
    { code: 'blue', label: 'Dólar Blue (Libre)', buyPrice: 1195.0, sellPrice: 1220.0 },
    { code: 'mep', label: 'Dólar MEP (AL30)', buyPrice: 1199.0, sellPrice: 1205.0 },
    { code: 'ccl', label: 'Contado con Liquidación (CCL)', buyPrice: 1209.0, sellPrice: 1215.0 },
    { code: 'cripto', label: 'Dólar Cripto (USDT)', buyPrice: 1203.0, sellPrice: 1212.0 },
  ]);

  const [baseCurrency, setBaseCurrency] = useState<CurrencyType>('oficial');

  // Estado del Simulador de Canje / Cable (MEP ➔ CCL)
  const [initialMepUsd, setInitialMepUsd] = useState<number>(10000);
  const [alycCommission, setAlycCommission] = useState<number>(0.5);

  // Estado del Simulador de Arbitraje Cripto
  const [initialCriptoArs, setInitialCriptoArs] = useState<number>(1500000);
  const [cryptoFee, setCryptoFee] = useState<number>(0.2);

  // Cálculos dinámicos
  const crossSpreads = ArbitrageCalculator.calculateCrossSpreads(prices, baseCurrency);

  const mepPrice = prices.find((p) => p.code === 'mep')?.sellPrice || 1205.0;
  const cclPrice = prices.find((p) => p.code === 'ccl')?.sellPrice || 1215.0;
  const usdtPrice = prices.find((p) => p.code === 'cripto')?.sellPrice || 1212.0;

  const cableResult = ArbitrageCalculator.calculateCableArbitrage({
    initialMepAmountUsd: initialMepUsd,
    mepPrice,
    cclPrice,
    alycCommissionPercent: alycCommission,
    parkingDays: 1,
  });

  const cryptoResult = ArbitrageCalculator.calculateCryptoArbitrage({
    initialArs: initialCriptoArs,
    usdtBuyPrice: usdtPrice,
    mepSellPrice: mepPrice,
    platformFeePercent: cryptoFee,
  });

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Header Banner */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 rounded-2xl bg-gradient-to-r from-slate-900 via-slate-800 to-slate-900 border border-gold/30 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-gold/15 text-gold border border-gold/30 shadow-sm">
            <ArrowRightLeft size={24} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-white tracking-tight flex items-center gap-2">
              Calculadora de Arbitraje & Brechas Cambiarias
              <Badge variant="gold" size="sm">EN VIVO</Badge>
            </h1>
            <p className="text-xs sm:text-sm text-slate-300">
              Matriz de brechas relativas, costo de canje cable y arbitraje cruzado entre cotizaciones oficiales y libres.
            </p>
          </div>
        </div>

        {/* Base Currency Selector */}
        <div className="flex items-center gap-2 bg-slate-950/70 p-1.5 rounded-xl border border-white/10 self-start md:self-auto">
          <span className="text-xs text-slate-400 pl-2 font-mono">Base:</span>
          {(['oficial', 'mep', 'ccl'] as const).map((curr) => (
            <button
              key={curr}
              onClick={() => setBaseCurrency(curr)}
              className={`px-3 py-1.5 text-xs font-bold rounded-lg uppercase tracking-wider transition-all ${
                baseCurrency === curr
                  ? 'bg-gold text-slate-950 shadow-md font-extrabold'
                  : 'text-slate-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {curr}
            </button>
          ))}
        </div>
      </div>

      {/* Cross-Spread Matrix Cards */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold uppercase tracking-wider text-slate-400 font-mono flex items-center gap-2">
          <TrendingUp size={16} className="text-gold" />
          Brechas Relativas vs Dólar {baseCurrency.toUpperCase()}
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {crossSpreads.map((spread) => {
            const isPositive = spread.spreadPercent >= 0;
            return (
              <Card
                key={spread.toCode}
                variant="default"
                className="p-4 bg-surface-container-low border border-surface-container-high hover:-translate-y-1 transition-all duration-200 shadow-soft"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-bold text-slate-400 font-mono uppercase">
                    {spread.toLabel}
                  </span>
                  <Badge variant={isPositive ? 'bullish' : 'bearish'} size="sm">
                    {isPositive ? `+${spread.spreadPercent}%` : `${spread.spreadPercent}%`}
                  </Badge>
                </div>

                <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-primary">
                  ${Math.abs(spread.spreadAmount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </div>

                <div className="text-[11px] text-outline mt-1 font-mono">
                  Diferencial vs {baseCurrency.toUpperCase()}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Simulator 1: Canje / Cable Spread (MEP -> CCL) */}
      <Card variant="default" accent="gold" className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-container-highest pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-gold rounded-xl shrink-0 shadow-sm">
              <Building size={18} />
            </div>
            <div>
              <h3 className="font-h2 text-base sm:text-lg">
                Simulador de Canje Cable (Dólar MEP ➔ Dólar CCL)
              </h3>
              <p className="font-subtitle text-xs">
                Transferencia y arbitraje de divisas locales hacia cuentas del exterior (Wall Street / Offshore)
              </p>
            </div>
          </div>

          <Badge variant="neutral" size="sm">
            CANJE CABLE: +{cableResult.cableSpreadPercent}%
          </Badge>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-surface-container-low p-4 sm:p-5 rounded-2xl border border-surface-container-high">
          {/* Amount USD */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-eyebrow">Capital MEP a Transferir (USD)</span>
              <span className="font-mono-tabular font-bold text-primary">
                USD {initialMepUsd.toLocaleString('es-AR')}
              </span>
            </div>
            <input
              type="range"
              min="1000"
              max="100000"
              step="1000"
              value={initialMepUsd}
              onChange={(e) => setInitialMepUsd(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-container-high rounded-full cursor-pointer transition-all"
            />
            <span className="text-[10px] font-mono text-outline block">
              Equivalente en Pesos: ${(initialMepUsd * mepPrice).toLocaleString('es-AR')} ARS
            </span>
          </div>

          {/* ALyC Commission */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-eyebrow">Comisión ALyC / Broker</span>
              <span className="font-mono-tabular font-bold text-secondary">
                {alycCommission.toFixed(2)}%
              </span>
            </div>
            <input
              type="range"
              min="0.1"
              max="2.0"
              step="0.05"
              value={alycCommission}
              onChange={(e) => setAlycCommission(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-container-high rounded-full cursor-pointer transition-all"
            />
            <span className="text-[10px] font-mono text-outline block">
              Comisión calculada: USD {cableResult.totalCommissionUsd.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Results 3-columns */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container-high">
            <span className="font-eyebrow block mb-1">Monto Neto Recibido en CCL</span>
            <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-emerald-400">
              USD {cableResult.netCclReceivedUsd.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </div>
            <span className="text-[10px] text-outline mt-1 block">Acreditado en el exterior</span>
          </div>

          <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container-high">
            <span className="font-eyebrow block mb-1">Costo Efectivo del Canje</span>
            <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-gold">
              {cableResult.netSpreadPercent}%
            </div>
            <span className="text-[10px] text-outline mt-1 block">Brecha neta con comisiones</span>
          </div>

          <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container-high">
            <span className="font-eyebrow block mb-1">Tipo de Cambio Implícito</span>
            <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-primary">
              ${cableResult.effectiveCostInArsPerCclUsd.toFixed(2)}
            </div>
            <span className="text-[10px] text-outline mt-1 block">Pesos por cada USD CCL neto</span>
          </div>
        </div>
      </Card>

      {/* Simulator 2: Arbitraje Cripto (USDT -> MEP) */}
      <Card variant="default" className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-surface-container-highest pb-3">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-primary text-gold rounded-xl shrink-0 shadow-sm">
              <Coins size={18} />
            </div>
            <div>
              <h3 className="font-h2 text-base sm:text-lg">
                Simulador de Arbitraje Cripto (USDT ➔ Dólar MEP)
              </h3>
              <p className="font-subtitle text-xs">
                Compra de stablecoins P2P/Exchange y liquidación contra bonos en el mercado bursátil
              </p>
            </div>
          </div>

          <Badge variant={cryptoResult.netProfitArs >= 0 ? 'bullish' : 'bearish'} size="sm">
            RETORNO: {cryptoResult.netReturnPercent >= 0 ? `+${cryptoResult.netReturnPercent}%` : `${cryptoResult.netReturnPercent}%`}
          </Badge>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-surface-container-low p-4 sm:p-5 rounded-2xl border border-surface-container-high">
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-eyebrow">Capital Inicial en Pesos (ARS)</span>
              <span className="font-mono-tabular font-bold text-primary">
                ${initialCriptoArs.toLocaleString('es-AR')}
              </span>
            </div>
            <input
              type="range"
              min="100000"
              max="10000000"
              step="50000"
              value={initialCriptoArs}
              onChange={(e) => setInitialCriptoArs(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-container-high rounded-full cursor-pointer transition-all"
            />
            <span className="text-[10px] font-mono text-outline block">
              Compra estimada: {cryptoResult.usdtPurchased.toLocaleString('es-AR', { minimumFractionDigits: 2 })} USDT (@ ${usdtPrice})
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="font-eyebrow">Fee de Plataforma / Exchange</span>
              <span className="font-mono-tabular font-bold text-secondary">
                {cryptoFee.toFixed(2)}%
              </span>
            </div>
            <input
              type="range"
              min="0.0"
              max="1.5"
              step="0.05"
              value={cryptoFee}
              onChange={(e) => setCryptoFee(parseFloat(e.target.value))}
              className="w-full h-2 bg-surface-container-high rounded-full cursor-pointer transition-all"
            />
            <span className="text-[10px] font-mono text-outline block">
              Comisión: ${cryptoResult.feeAmountArs.toLocaleString('es-AR', { minimumFractionDigits: 2 })} ARS
            </span>
          </div>
        </div>

        {/* Results */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container-high">
            <span className="font-eyebrow block mb-1">Monto Liquidado en MEP</span>
            <div className="text-xl sm:text-2xl font-bold font-mono-tabular text-primary">
              ${cryptoResult.netMepArs.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </div>
            <span className="text-[10px] text-outline mt-1 block">Pesos finales acreditados</span>
          </div>

          <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container-high">
            <span className="font-eyebrow block mb-1">Ganancia Neta en Pesos</span>
            <div className={`text-xl sm:text-2xl font-bold font-mono-tabular ${cryptoResult.netProfitArs >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {cryptoResult.netProfitArs >= 0 ? `+$${cryptoResult.netProfitArs.toLocaleString('es-AR', { minimumFractionDigits: 2 })}` : `-$${Math.abs(cryptoResult.netProfitArs).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`}
            </div>
            <span className="text-[10px] text-outline mt-1 block">Diferencial neto</span>
          </div>

          <div className="p-4 rounded-xl bg-surface-container-low border border-surface-container-high">
            <span className="font-eyebrow block mb-1">Rendimiento Efectivo</span>
            <div className={`text-xl sm:text-2xl font-bold font-mono-tabular ${cryptoResult.netReturnPercent >= 0 ? 'text-emerald-400' : 'text-rose-400'}`}>
              {cryptoResult.netReturnPercent >= 0 ? `+${cryptoResult.netReturnPercent}%` : `${cryptoResult.netReturnPercent}%`}
            </div>
            <span className="text-[10px] text-outline mt-1 block">Retorno sobre capital invertido</span>
          </div>
        </div>
      </Card>
    </div>
  );
};
