import React, { useEffect, useState } from 'react';
import { Loader } from '@core/ui/components/Loader';
import { BcraBalanceCard } from './BcraBalanceCard';
import { InterestRatesTable } from './InterestRatesTable';
import { MacroSeriesComparator } from './MacroSeriesComparator';
import { TradeBalanceCard } from './TradeBalanceCard';
import { CarryTradeSimulator } from './CarryTradeSimulator';
import { GetInstitutionalStatsUseCase } from '../application/GetInstitutionalStatsUseCase';
import { BackendInstitutionalStatsRepository } from '../infrastructure/BackendInstitutionalStatsRepository';
import { InstitutionalStatsDto } from '../application/InstitutionalStatsRepositoryPort';
import { PageHeader } from '@core/ui/components/PageHeader';

export const InstitutionalStatsView: React.FC<{
  activeSubItem?: string | null;
}> = ({ activeSubItem }) => {
  const [data, setData] = useState<InstitutionalStatsDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeSubItem) {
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
  }, [activeSubItem]);

  const repo = new BackendInstitutionalStatsRepository();
  const useCase = new GetInstitutionalStatsUseCase(repo);

  const fetchStats = async () => {
    if (!data) {
      setLoading(true);
    }

    try {
      const result = await useCase.execute();
      if (result) {
        setData(result);
      }
    } catch (err) {
      console.error('[InstitutionalStatsView] Error fetching institutional stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStats();
  }, []);

  if (loading || !data) {
    return (
      <Loader label="Cargando estadísticas oficiales del BCRA, INDEC, argly y ArgentinaDatos" />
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
        <BcraBalanceCard balance={data.balanceSheet} />
      </div>

      {/* Macro Comparative Historical Series */}
      <div id="series-section">
        <MacroSeriesComparator series={data.series} />
      </div>

      {/* Real Rate vs Inflation Simulator */}
      <div id="carry-section">
        <CarryTradeSimulator />
      </div>

      {/* Interest Rates y Trade Balance Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div id="rates-section" className="lg:col-span-2 min-w-0">
          <InterestRatesTable rates={data.rates} />
        </div>
        <div className="lg:col-span-1">
          <TradeBalanceCard tradeSummary={data.tradeBalanceSummary} />
        </div>
      </div>
    </div>
  );
};
