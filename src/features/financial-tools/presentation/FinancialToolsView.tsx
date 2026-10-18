import React, { useState, useEffect } from 'react';
import { ArrowRightLeft, Calculator, FileSpreadsheet } from 'lucide-react';
import { ArbitrageCalculatorView } from './ArbitrageCalculatorView';
import { RealRateProjectorView } from './RealRateProjectorView';
import { InstitutionalExportModal } from './InstitutionalExportModal';

interface FinancialToolsViewProps {
  activeSubItem?: string | null;
}

export const FinancialToolsView: React.FC<FinancialToolsViewProps> = ({ activeSubItem }) => {
  const [activeTab, setActiveTab] = useState<'arbitrage' | 'real-rate' | 'dossier'>('arbitrage');
  const [isExportModalOpen, setIsExportModalOpen] = useState(false);

  useEffect(() => {
    if (activeSubItem === 'real-rate') {
      setActiveTab('real-rate');
    } else if (activeSubItem === 'dossier') {
      setActiveTab('dossier');
      setIsExportModalOpen(true);
    } else {
      setActiveTab('arbitrage');
    }
  }, [activeSubItem]);

  return (
    <div className="space-y-6">
      {/* Tab Navigation */}
      <div className="flex border-b border-surface-container-highest gap-2 overflow-x-auto pb-1">
        <button
          onClick={() => setActiveTab('arbitrage')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'arbitrage'
              ? 'bg-gold text-slate-950 shadow-md font-extrabold'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <ArrowRightLeft size={16} />
          Calculadora de Arbitraje & Brechas
        </button>

        <button
          onClick={() => setActiveTab('real-rate')}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'real-rate'
              ? 'bg-gold text-slate-950 shadow-md font-extrabold'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <Calculator size={16} />
          Proyector de Tasa Real (Lecaps vs CER)
        </button>

        <button
          onClick={() => {
            setActiveTab('dossier');
            setIsExportModalOpen(true);
          }}
          className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all whitespace-nowrap ${
            activeTab === 'dossier'
              ? 'bg-gold text-slate-950 shadow-md font-extrabold'
              : 'text-slate-400 hover:text-white hover:bg-white/5'
          }`}
        >
          <FileSpreadsheet size={16} />
          Exportar Dossier (PDF / Excel)
        </button>
      </div>

      {/* Active Tab View */}
      {activeTab === 'arbitrage' && <ArbitrageCalculatorView />}
      {activeTab === 'real-rate' && <RealRateProjectorView />}
      {activeTab === 'dossier' && (
        <div className="py-8 text-center space-y-3">
          <p className="text-sm text-slate-400">
            Haz clic a continuación para abrir el Centro de Exportación Institucional:
          </p>
          <button
            onClick={() => setIsExportModalOpen(true)}
            className="px-6 py-2.5 bg-gold text-slate-950 font-bold rounded-xl shadow-lg hover:bg-gold-light transition-all"
          >
            Abrir Centro de Exportación (PDF / Excel)
          </button>
        </div>
      )}

      {/* Export Modal */}
      <InstitutionalExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
      />
    </div>
  );
};
