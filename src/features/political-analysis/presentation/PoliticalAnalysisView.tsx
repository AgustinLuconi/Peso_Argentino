import React, { useEffect, useState } from 'react';
import { Loader } from '@core/ui/components/Loader';
import { GovernanceRadarCard } from './GovernanceRadarCard';
import { LegislativeTrackerTable } from './LegislativeTrackerTable';
import { RigiAndReformPillars } from './RigiAndReformPillars';
import { GetPoliticalAnalysisUseCase } from '../application/GetPoliticalAnalysisUseCase';
import { BackendPoliticalRepository } from '../infrastructure/BackendPoliticalRepository';
import { PoliticalAnalysisDto } from '../application/PoliticalRepositoryPort';
import { PageHeader } from '@core/ui/components/PageHeader';

export const PoliticalAnalysisView: React.FC<{
  activeSubItem?: string | null;
}> = ({ activeSubItem }) => {
  const [data, setData] = useState<PoliticalAnalysisDto | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (activeSubItem) {
      if (activeSubItem === 'radar') {
        document.getElementById('radar-section')?.scrollIntoView({ behavior: 'smooth' });
      } else if (activeSubItem === 'rigi') {
        document.getElementById('rigi-section')?.scrollIntoView({ behavior: 'smooth' });
      } else if (activeSubItem === 'laws') {
        document.getElementById('laws-section')?.scrollIntoView({ behavior: 'smooth' });
      }
    }
  }, [activeSubItem]);

  const repo = new BackendPoliticalRepository();
  const useCase = new GetPoliticalAnalysisUseCase(repo);

  const fetchPoliticalData = async () => {
    if (!data) {
      setLoading(true);
    }

    try {
      const result = await useCase.execute();
      if (result) {
        setData(result);
      }
    } catch (err) {
      console.error('[PoliticalAnalysisView] Error fetching political data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPoliticalData();
  }, []);

  if (loading || !data) {
    return (
      <Loader label="Evaluando radar político y monitor legislativo desde el backend" />
    );
  }

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Política y leyes"
        subtitle="Riesgo institucional, reformas en el Congreso e inversiones bajo el RIGI."
      />

      {/* Governance y Political Risk Radar */}
      <div id="radar-section">
        <GovernanceRadarCard riskIndex={data.riskIndex} />
      </div>

      {/* RIGI Pipeline y Structural Reform Pillars */}
      <div id="rigi-section">
        <RigiAndReformPillars
          rigiSummary={data.rigiSummary}
          executiveBriefing={data.executiveBriefing}
        />
      </div>

      {/* Legislative y DNU Tracker */}
      <div id="laws-section">
        <LegislativeTrackerTable items={data.legislativeItems} />
      </div>
    </div>
  );
};
