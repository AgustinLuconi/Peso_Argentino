import React, { useEffect, useState } from 'react';
import { useApp } from '@app/providers/AppContext';
import { Loader } from '@core/ui/components/Loader';
import { LoadError } from '@core/ui/components/LoadError';
import { BcraBalanceCard } from './BcraBalanceCard';
import { InterestRatesTable } from './InterestRatesTable';
import { MacroSeriesComparator } from './MacroSeriesComparator';
import { TradeBalanceCard } from './TradeBalanceCard';
import { CarryTradeSimulator } from './CarryTradeSimulator';
import { BackendInstitutionalStatsRepository } from '../infrastructure/BackendInstitutionalStatsRepository';
import { InstitutionalStatsDto } from '../application/InstitutionalStatsRepositoryPort';
import { PageHeader } from '@core/ui/components/PageHeader';

const repository = new BackendInstitutionalStatsRepository();

/** Cifras cargadas a mano: el INDEC no ofrece una API para este dato. No se actualizan solas. */
const TRADE_SUMMARY = {
  exportsUsd: 68_200_000_000,
  importsUsd: 53_700_000_000,
  surplusUsd: 14_500_000_000,
  period: 'Acumulado anual',
};

export const InstitutionalStatsView: React.FC<{
  activeSubItem?: string | null;
}> = ({ activeSubItem }) => {
  const [data, setData] = useState<InstitutionalStatsDto | null>(null);
  const [hasFailed, setHasFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const { referenceUsdRate } = useApp();
  const isReady = data !== null;

  useEffect(() => {
    if (isReady && activeSubItem) {
      if (activeSubItem === 'balance') {
        document.getElementById('balance-section')?.scrollIntoView({ behavior: 'smooth' });
      } else if (activeSubItem === 'series') {
        document.getElementById('series-section')?.scrollIntoView({ behavior: 'smooth' });
      } else if (activeSubItem === 'carry') {
        document.getElementById('carry-section')?.scrollIntoView({ behavior: 'smooth' });
      } else if (activeSubItem === 'rates') {
        document.getElementById('rates-section')?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [activeSubItem, isReady]);

  useEffect(() => {
    let alive = true;
    setHasFailed(false);
    repository
      .getInstitutionalStats()
      .then((result) => alive && setData(result))
      .catch((error) => {
        console.warn('[InstitutionalStatsView]', error);
        if (alive) setHasFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [attempt]);

  if (!data) {
    return hasFailed ? (
      <LoadError
        title="No pudimos traer los datos del Banco Central"
        detail="El servidor no respondió. Si estuvo un rato sin uso, puede tardar un minuto en despertarse."
        onRetry={() => setAttempt((n) => n + 1)}
      />
    ) : (
      <Loader label="Buscando los datos del Banco Central" />
    );
  }

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Header Banner */}
      <PageHeader
        title="Banco Central"
        subtitle="Balance, reservas, agregados monetarios y tasas, con datos del BCRA y el INDEC."
      />

      {/* BCRA Balance Consolidated Sheet */}
      <div id="balance-section">
        <BcraBalanceCard macro={data.macro} />
      </div>

      {/* Macro Comparative Historical Series */}
      <div id="series-section">
        <MacroSeriesComparator series={data.series} />
      </div>

      {/* Real Rate vs Inflation Simulator */}
      <div id="carry-section">
        {referenceUsdRate > 0 && <CarryTradeSimulator macro={data.macro} dollar={referenceUsdRate} />}
      </div>

      {/* Interest Rates y Trade Balance Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div id="rates-section" className="lg:col-span-2 min-w-0">
          <InterestRatesTable />
        </div>
        <div className="lg:col-span-1">
          <TradeBalanceCard tradeSummary={TRADE_SUMMARY} />
        </div>
      </div>
    </div>
  );
};
