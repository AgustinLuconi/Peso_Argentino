import React, { useEffect, useState } from 'react';
import { decimal, fixed } from '@core/utils/format';
import { Card } from '@core/ui/components/Card';
import { Loader } from '@core/ui/components/Loader';
import { LoadError } from '@core/ui/components/LoadError';
import { Badge } from '@core/ui/components/Badge';
import { Segmented } from '@core/ui/components/Segmented';
import { DolarApiQuoteRepository } from '@features/dashboard/infrastructure/DolarApiQuoteRepository';
import { CurrencyType, CurrencyPricePoint } from '../domain/ArbitrageModels';
import { ArbitrageCalculator } from '../application/ArbitrageCalculator';

type BaseCurrency = Extract<CurrencyType, 'oficial' | 'mep' | 'ccl'>;

const BASE_NAMES: Readonly<Record<BaseCurrency, string>> = { oficial: 'oficial', mep: 'MEP', ccl: 'CCL' };

const BASES = [
  { id: 'oficial', label: 'Oficial' },
  { id: 'mep', label: 'MEP' },
  { id: 'ccl', label: 'CCL' },
] as const;

const LABELS: Readonly<Partial<Record<CurrencyType, string>>> = {
  oficial: 'Dólar oficial',
  blue: 'Dólar blue',
  mep: 'Dólar MEP',
  ccl: 'Contado con liqui',
  cripto: 'Dólar cripto',
};

export const ArbitrageCalculatorView: React.FC = () => {
  const [prices, setPrices] = useState<readonly CurrencyPricePoint[]>([])
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setHasFailed(false);
    new DolarApiQuoteRepository()
      .getDashboardMetrics()
      .then(({ quotes }) => {
        if (!alive) return;
        setPrices(
          quotes.flatMap((q) => {
            const label = LABELS[q.type as CurrencyType];
            return label
              ? [{ code: q.type as CurrencyType, label, buyPrice: q.buyPrice.amount, sellPrice: q.sellPrice.amount }]
              : [];
          })
        );
      })
      .catch(() => alive && setHasFailed(true));
    return () => {
      alive = false;
    };
  }, [attempt]);

  const [baseCurrency, setBaseCurrency] = useState<BaseCurrency>('oficial');

  // Estado del Simulador de Canje / Cable (MEP CCL)
  const [initialMepUsd, setInitialMepUsd] = useState<number>(10000);
  const [alycCommission, setAlycCommission] = useState<number>(0.5);

  // Estado del Simulador de Arbitraje Cripto
  const [initialCriptoArs, setInitialCriptoArs] = useState<number>(1500000);
  const [cryptoFee, setCryptoFee] = useState<number>(0.2);

  // Cálculos dinámicos
  const crossSpreads = ArbitrageCalculator.calculateCrossSpreads(prices, baseCurrency);

  const mepPrice = prices.find((p) => p.code === 'mep')?.sellPrice ?? 0;
  const cclPrice = prices.find((p) => p.code === 'ccl')?.sellPrice ?? 0;
  const usdtPrice = prices.find((p) => p.code === 'cripto')?.sellPrice ?? 0;

  if (!mepPrice || !cclPrice || !usdtPrice) {
    return hasFailed || prices.length > 0 ? (
      <LoadError
        title="Falta alguna cotización"
        detail="Para comparar necesitamos el MEP, el contado con liqui y el dólar cripto. Probá de nuevo en un minuto."
        onRetry={() => setAttempt((n) => n + 1)}
      />
    ) : (
      <Loader label="Buscando las cotizaciones" />
    );
  }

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
    <div className="space-y-6 duration-200">
      <div className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2>Brecha contra el {BASE_NAMES[baseCurrency]}</h2>
          <Segmented options={BASES} value={baseCurrency} onChange={setBaseCurrency} label="Dólar de base" />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {crossSpreads.map((spread) => {
            const isPositive = spread.spreadPercent >= 0;
            return (
              <Card
                key={spread.toCode}
                className="p-4 sm:p-5"
              >
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-semibold text-muted num">
                    {spread.toLabel}
                  </span>
                  <Badge variant={isPositive ? 'up' : 'down'}>
                    {isPositive ? `+${decimal(spread.spreadPercent)}%` : `${decimal(spread.spreadPercent)}%`}
                  </Badge>
                </div>

                <div className="text-xl sm:text-2xl font-semibold num text-ink">
                  ${Math.abs(spread.spreadAmount).toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                </div>

                <div className="text-xs text-faint mt-1 num">
                  Diferencial vs {BASE_NAMES[baseCurrency]}
                </div>
              </Card>
            );
          })}
        </div>
      </div>

      {/* Simulator 1: Canje / Cable Spread (MEP -> CCL) */}
      <Card className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2.5">
            <div>
              <h3 className="font-semibold text-base sm:text-lg">
                Simulador de canje cable de MEP a CCL
              </h3>
              <p className="text-muted text-xs">
                Transferencia y arbitraje de divisas locales hacia cuentas del exterior (Wall Street / offshore)
              </p>
            </div>
          </div>

          <Badge variant="neutral">
            Canje: +{decimal(cableResult.cableSpreadPercent)}%
          </Badge>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-sunken p-4 sm:p-5 rounded-2xl">
          {/* Amount USD */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="label">Capital MEP a transferir (USD)</span>
              <span className="num font-semibold text-ink">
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
              className="w-full h-2 bg-line rounded-full cursor-pointer transition-all"
            />
            <span className="text-[11px] num text-faint block">
              Equivalente en pesos: ${(initialMepUsd * mepPrice).toLocaleString('es-AR')} ARS
            </span>
          </div>

          {/* ALyC Commission */}
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="label">Comisión ALyC / broker</span>
              <span className="num font-semibold text-brand">
                {fixed(alycCommission, 2)}%
              </span>
            </div>
            <input
              type="range"
              min="0.1"
              max="2.0"
              step="0.05"
              value={alycCommission}
              onChange={(e) => setAlycCommission(parseFloat(e.target.value))}
              className="w-full h-2 bg-line rounded-full cursor-pointer transition-all"
            />
            <span className="text-[11px] num text-faint block">
              Comisión calculada: USD {cableResult.totalCommissionUsd.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>

        {/* Results 3-columns */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-sunken">
            <span className="label block mb-1">Monto neto recibido en CCL</span>
            <div className="text-xl sm:text-2xl font-semibold num text-brand">
              USD {cableResult.netCclReceivedUsd.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </div>
            <span className="text-[11px] text-faint mt-1 block">Acreditado en el exterior</span>
          </div>

          <div className="p-4 rounded-xl bg-sunken">
            <span className="label block mb-1">Costo efectivo del canje</span>
            <div className="text-xl sm:text-2xl font-semibold num text-brand">
              {decimal(cableResult.netSpreadPercent)}%
            </div>
            <span className="text-[11px] text-faint mt-1 block">Brecha neta con comisiones</span>
          </div>

          <div className="p-4 rounded-xl bg-sunken">
            <span className="label block mb-1">Tipo de cambio implícito</span>
            <div className="text-xl sm:text-2xl font-semibold num text-ink">
              ${fixed(cableResult.effectiveCostInArsPerCclUsd, 2)}
            </div>
            <span className="text-[11px] text-faint mt-1 block">Pesos por cada USD CCL neto</span>
          </div>
        </div>
      </Card>

      {/* Simulator 2: Arbitraje Cripto (USDT -> MEP) */}
      <Card className="p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-line pb-3">
          <div className="flex items-center gap-2.5">
            <div>
              <h3 className="font-semibold text-base sm:text-lg">
                Simulador de arbitraje cripto de USDT a MEP
              </h3>
              <p className="text-muted text-xs">
                Compra de stablecoins P2P/Exchange y liquidación contra bonos en el mercado bursátil
              </p>
            </div>
          </div>

          <Badge variant={cryptoResult.netProfitArs >= 0 ? 'up' : 'down'}>
            Retorno: {cryptoResult.netReturnPercent >= 0 ? `+${decimal(cryptoResult.netReturnPercent)}%` : `${decimal(cryptoResult.netReturnPercent)}%`}
          </Badge>
        </div>

        {/* Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 bg-sunken p-4 sm:p-5 rounded-2xl">
          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="label">Capital inicial en pesos (ARS)</span>
              <span className="num font-semibold text-ink">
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
              className="w-full h-2 bg-line rounded-full cursor-pointer transition-all"
            />
            <span className="text-[11px] num text-faint block">
              Compra estimada: {cryptoResult.usdtPurchased.toLocaleString('es-AR', { minimumFractionDigits: 2 })} USDT (@ ${usdtPrice})
            </span>
          </div>

          <div className="space-y-1.5">
            <div className="flex justify-between items-center text-xs">
              <span className="label">Fee de plataforma / exchange</span>
              <span className="num font-semibold text-brand">
                {fixed(cryptoFee, 2)}%
              </span>
            </div>
            <input
              type="range"
              min="0.0"
              max="1.5"
              step="0.05"
              value={cryptoFee}
              onChange={(e) => setCryptoFee(parseFloat(e.target.value))}
              className="w-full h-2 bg-line rounded-full cursor-pointer transition-all"
            />
            <span className="text-[11px] num text-faint block">
              Comisión: ${cryptoResult.feeAmountArs.toLocaleString('es-AR', { minimumFractionDigits: 2 })} ARS
            </span>
          </div>
        </div>

        {/* Results */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-sunken">
            <span className="label block mb-1">Monto liquidado en MEP</span>
            <div className="text-xl sm:text-2xl font-semibold num text-ink">
              ${cryptoResult.netMepArs.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
            </div>
            <span className="text-[11px] text-faint mt-1 block">Pesos finales acreditados</span>
          </div>

          <div className="p-4 rounded-xl bg-sunken">
            <span className="label block mb-1">Ganancia neta en pesos</span>
            <div className={`text-xl sm:text-2xl font-semibold num ${cryptoResult.netProfitArs >= 0 ? 'text-up' : 'text-down'}`}>
              {cryptoResult.netProfitArs >= 0 ? `+$${cryptoResult.netProfitArs.toLocaleString('es-AR', { minimumFractionDigits: 2 })}` : `-$${Math.abs(cryptoResult.netProfitArs).toLocaleString('es-AR', { minimumFractionDigits: 2 })}`}
            </div>
            <span className="text-[11px] text-faint mt-1 block">Diferencial neto</span>
          </div>

          <div className="p-4 rounded-xl bg-sunken">
            <span className="label block mb-1">Rendimiento efectivo</span>
            <div className={`text-xl sm:text-2xl font-semibold num ${cryptoResult.netReturnPercent >= 0 ? 'text-up' : 'text-down'}`}>
              {cryptoResult.netReturnPercent >= 0 ? `+${decimal(cryptoResult.netReturnPercent)}%` : `${decimal(cryptoResult.netReturnPercent)}%`}
            </div>
            <span className="text-[11px] text-faint mt-1 block">Retorno sobre capital invertido</span>
          </div>
        </div>
      </Card>
    </div>
  );
};
