import React, { useEffect, useState } from 'react';
import { Loader } from '@core/ui/components/Loader';
import { BondHeaderMetrics } from './BondHeaderMetrics';
import { InteractiveYieldCalculator } from './InteractiveYieldCalculator';
import { CashFlowScheduleTable } from './CashFlowScheduleTable';
import { ParitySpreadCard } from './ParitySpreadCard';
import { GetBondDetailUseCase } from '../application/GetBondDetailUseCase';
import { BackendBondRepository } from '../infrastructure/BackendBondRepository';
import { BondDetail } from '../domain/BondDetail';
import { Button } from '@core/ui/components/Button';
import { PageHeader } from '@core/ui/components/PageHeader';
import { Segmented } from '@core/ui/components/Segmented';

const BONDS = [
  { id: 'AL30', label: 'AL30, ley argentina' },
  { id: 'GD30', label: 'GD30, ley de Nueva York' },
];

export const BondDetailView: React.FC<{
  initialTicker?: string;
  onBackToMarkets?: () => void;
  activeSubItem?: string | null;
}> = ({ initialTicker = 'AL30', onBackToMarkets, activeSubItem }) => {
  const [ticker, setTicker] = useState(initialTicker);
  const [bond, setBond] = useState<BondDetail | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeSubItem) {
      if (activeSubItem === 'calc') {
        document.getElementById('bond-calc-section')?.scrollIntoView({ behavior: 'smooth' });
      } else if (activeSubItem === 'waterfall') {
        document.getElementById('bond-waterfall-section')?.scrollIntoView({ behavior: 'smooth' });
      } else if (activeSubItem === 'schedule') {
        document.getElementById('bond-schedule-section')?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [activeSubItem]);

  const fetchBond = async (bondTicker: string) => {
    if (!bond) {
      setLoading(true);
    }
    try {
      const repo = new BackendBondRepository();
      const useCase = new GetBondDetailUseCase(repo);
      const result = await useCase.execute(bondTicker);
      if (result) {
        setBond(result);
      }
    } catch (err) {
      console.error(`[BondDetailView] Error fetching bond details for ${bondTicker}:`, err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBond(ticker);
  }, [ticker]);

  if (loading || !bond) {
    return (
      <Loader label={`Calculando estructura financiera del bono ${ticker}`} />
    );
  }

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title={bond.ticker}
        subtitle={`${bond.name}. Emisor: ${bond.issuer}. ISIN ${bond.isin}.`}
        actions={
          <>
            <Segmented options={BONDS} value={ticker} onChange={setTicker} label="Bono" />
            {onBackToMarkets && (
              <Button variant="outline" size="sm" onClick={onBackToMarkets}>
                Ver todos los bonos
              </Button>
            )}
          </>
        }
      />

      {/* Primary Quantitative Header Metrics */}
      <BondHeaderMetrics bond={bond} />

      {/* Interactive Yield Calculator */}
      <div id="bond-calc-section">
        <InteractiveYieldCalculator bond={bond} />
      </div>

      {/* Secondary Analysis Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4 sm:gap-6">
        <div id="bond-waterfall-section" className="xl:col-span-1 min-w-0">
          <ParitySpreadCard bond={bond} />
        </div>
        <div id="bond-schedule-section" className="xl:col-span-2 min-w-0">
          <CashFlowScheduleTable cashFlows={bond.cashFlows} />
        </div>
      </div>
    </div>
  );
};
