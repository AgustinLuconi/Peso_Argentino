import React, { useEffect, useState } from 'react';
import { Button } from '@core/ui/components/Button';
import { Loader } from '@core/ui/components/Loader';
import { LoadError } from '@core/ui/components/LoadError';
import { PageHeader } from '@core/ui/components/PageHeader';
import { BondDetail } from '../domain/BondDetail';
import { BackendBondRepository } from '../infrastructure/BackendBondRepository';
import { BondHeaderMetrics } from './BondHeaderMetrics';
import { CashFlowScheduleTable } from './CashFlowScheduleTable';
import { InteractiveYieldCalculator } from './InteractiveYieldCalculator';
import { ParitySpreadCard } from './ParitySpreadCard';

const BONDS = [
  { law: 'Ley argentina', tickers: ['AL29', 'AL30', 'AL35', 'AE38', 'AL41'] },
  { law: 'Ley de Nueva York', tickers: ['GD29', 'GD30', 'GD35', 'GD38', 'GD41', 'GD46'] },
] as const;

const SECTION_IDS: Readonly<Record<string, string>> = {
  calc: 'bond-calc-section',
  waterfall: 'bond-waterfall-section',
  schedule: 'bond-schedule-section',
};

const repository = new BackendBondRepository();

export const BondDetailView: React.FC<{
  initialTicker?: string;
  onBackToMarkets?: () => void;
  activeSubItem?: string | null;
}> = ({ initialTicker = 'AL30', onBackToMarkets, activeSubItem }) => {
  const [ticker, setTicker] = useState(initialTicker);
  const [bond, setBond] = useState<BondDetail | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let alive = true;
    setHasFailed(false);
    repository
      .getBondByTicker(ticker)
      .then((result) => alive && setBond(result))
      .catch((error) => {
        console.warn('[BondDetailView]', error);
        if (!alive) return;
        setBond(null);
        setHasFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [ticker, attempt]);

  const isReady = bond !== null;
  useEffect(() => {
    if (isReady && activeSubItem) document.getElementById(SECTION_IDS[activeSubItem])?.scrollIntoView();
  }, [activeSubItem, isReady]);

  const time = bond && new Date(bond.asOf).toLocaleTimeString('es-AR', { hour: '2-digit', minute: '2-digit', hour12: false });

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title={bond ? `${bond.ticker} rinde ${bond.tir.format({ showSign: false, decimals: 1 })} anual en dólares` : ticker}
        subtitle={
          bond
            ? `${bond.name}, ${bond.law.toLowerCase()}.${bond.isin ? ` ISIN ${bond.isin}.` : ''} Precio de ${bond.source}, consultado a las ${time}.`
            : 'Bono del Tesoro en dólares'
        }
        actions={
          <>
            <select
              value={ticker}
              onChange={(e) => setTicker(e.target.value)}
              aria-label="Elegir bono"
              className="app-input-control h-9 !w-auto font-medium"
            >
              {BONDS.map((group) => (
                <optgroup key={group.law} label={group.law}>
                  {group.tickers.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </optgroup>
              ))}
            </select>
            {onBackToMarkets && (
              <Button variant="outline" size="sm" onClick={onBackToMarkets}>
                Comparar bonos
              </Button>
            )}
          </>
        }
      />

      {hasFailed && (
        <LoadError
          title={`No tenemos el precio de ${ticker}`}
          detail="Sin un precio real no podemos calcular su rendimiento. Probá de nuevo en un minuto o elegí otro bono."
          onRetry={() => setAttempt((n) => n + 1)}
        />
      )}
      {!hasFailed && !bond && <Loader label={`Buscando el precio de ${ticker}`} />}

      {bond && (
        <>
          <BondHeaderMetrics bond={bond} />
          <div id="bond-calc-section">
            <InteractiveYieldCalculator bond={bond} />
          </div>
          <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
            <div id="bond-waterfall-section" className="min-w-0">
              <ParitySpreadCard bond={bond} />
            </div>
            <div id="bond-schedule-section" className="xl:col-span-2 min-w-0">
              <CashFlowScheduleTable cashFlows={bond.cashFlows} />
            </div>
          </div>
        </>
      )}
    </div>
  );
};
