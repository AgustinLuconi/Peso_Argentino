import React, { useState, useEffect } from 'react';
import { FileDown } from 'lucide-react';
import { Button } from '@core/ui/components/Button';
import { PageHeader } from '@core/ui/components/PageHeader';
import { Tabs } from '@core/ui/components/Tabs';
import { ArbitrageCalculatorView } from './ArbitrageCalculatorView';
import { RealRateProjectorView } from './RealRateProjectorView';
import { InstitutionalExportModal } from './InstitutionalExportModal';

interface FinancialToolsViewProps {
  activeSubItem?: string | null;
}

const TABS = [
  { id: 'arbitrage', label: 'Arbitraje de dólares' },
  { id: 'real-rate', label: 'Tasa real: Lecaps o CER' },
];

export const FinancialToolsView: React.FC<FinancialToolsViewProps> = ({ activeSubItem }) => {
  const [activeTab, setActiveTab] = useState('arbitrage');
  const [isExportOpen, setIsExportOpen] = useState(false);

  useEffect(() => {
    if (activeSubItem === 'dossier') setIsExportOpen(true);
    else setActiveTab(activeSubItem === 'real-rate' ? 'real-rate' : 'arbitrage');
  }, [activeSubItem]);

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Calculadoras"
        subtitle="Medí si conviene pasar de un dólar a otro y qué instrumento en pesos le gana a la inflación."
        actions={
          <Button size="sm" icon={<FileDown size={15} />} onClick={() => setIsExportOpen(true)}>
            Exportar informe
          </Button>
        }
      />
      <Tabs tabs={TABS} activeTab={activeTab} onChange={setActiveTab} />
      {activeTab === 'real-rate' ? <RealRateProjectorView /> : <ArbitrageCalculatorView />}
      <InstitutionalExportModal isOpen={isExportOpen} onClose={() => setIsExportOpen(false)} />
    </div>
  );
};
