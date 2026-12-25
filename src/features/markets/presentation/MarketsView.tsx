import React, { useEffect, useState, useRef } from 'react';
import { Loader } from '@core/ui/components/Loader';
import { MervalIndicesHeader } from './MervalIndicesHeader';
import { MarketAssetTable } from './MarketAssetTable';
import { AssetAnalysisModal } from './AssetAnalysisModal';
import { LecapsCurveView } from './LecapsCurveView';
import { SovereignBondsCurveView } from './SovereignBondsCurveView';
import { CerBondsCurveView } from './CerBondsCurveView';
import { GetMarketAssetsUseCase } from '../application/GetMarketAssetsUseCase';
import { BackendMarketRepository } from '../infrastructure/BackendMarketRepository';
import { MarketAssetsDto } from '../application/MarketRepositoryPort';
import { Tabs } from '@core/ui/components/Tabs';
import { Card } from '@core/ui/components/Card';
import { PageHeader } from '@core/ui/components/PageHeader';
import { BarChart2 } from 'lucide-react';

export const MarketsView: React.FC<{
  onSelectBondDetail?: (ticker: string) => void;
  activeSubItem?: string | null;
}> = ({ onSelectBondDetail, activeSubItem }) => {
  const [data, setData] = useState<MarketAssetsDto | null>(null);
  const [activeTab, setActiveTab] = useState('panel-lider');
  const [loading, setLoading] = useState(true);
  const [selectedAnalysisTicker, setSelectedAnalysisTicker] = useState<string | null>(null);
  const explorerRef = useRef<HTMLDivElement>(null);

  const repo = new BackendMarketRepository();
  const useCase = new GetMarketAssetsUseCase(repo);

  const fetchMarkets = async () => {
    if (!data) {
      setLoading(true);
    }

    try {
      const result = await useCase.execute();
      if (result) {
        setData(result);
      }
    } catch (err) {
      console.error('[MarketsView] Error fetching markets data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMarkets();
  }, []);

  // Handle deep-linking from sub-menu
  useEffect(() => {
    if (activeSubItem) {
      if (
        activeSubItem === 'panel-lider' ||
        activeSubItem === 'panel-general' ||
        activeSubItem === 'adrs' ||
        activeSubItem === 'cedears' ||
        activeSubItem === 'bonos-usd' ||
        activeSubItem === 'bonos-pesos' ||
        activeSubItem === 'curva-lecaps' ||
        activeSubItem === 'bonos-extranjeros' ||
        activeSubItem === 'commodities' ||
        activeSubItem === 'cripto-divisas'
      ) {
        setActiveTab(activeSubItem);
        setTimeout(() => {
          explorerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      } else if (activeSubItem === 'lecaps') {
        setActiveTab('curva-lecaps');
        setTimeout(() => {
          explorerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      } else if (activeSubItem === 'merval') {
        setActiveTab('panel-lider');
        setTimeout(() => {
          explorerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      } else if (activeSubItem === 'bonds') {
        setActiveTab('bonos-usd');
        setTimeout(() => {
          explorerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }, 100);
      }
    }
  }, [activeSubItem]);

  if (loading || !data) {
    return (
      <Loader label="Cargando cotizaciones y análisis en vivo del mercado de capitales" />
    );
  }

  // Filtrado por categorías de mercado
  const panelLider = data.assets.filter((a) => a.category === 'panel-lider');
  const panelGeneral = data.assets.filter((a) => a.category === 'panel-general');
  const adrs = data.assets.filter((a) => a.category === 'adrs');
  const cedears = data.assets.filter((a) => a.category === 'cedears');
  const bondsUsd = data.assets.filter((a) => a.category === 'bonos-usd');
  const bondsPesos = data.assets.filter((a) => a.category === 'bonos-pesos');
  const bondsForeign = data.assets.filter((a) => a.category === 'bonos-extranjeros');
  const commodities = data.assets.filter((a) => a.category === 'commodities');
  const criptoDivisas = data.assets.filter((a) => a.category === 'cripto-divisas');

  const tabList = [
    { id: 'panel-lider', label: 'Panel líder', count: panelLider.length },
    { id: 'panel-general', label: 'Panel general', count: panelGeneral.length },
    { id: 'curva-lecaps', label: 'Curva de Lecaps' },
    { id: 'adrs', label: 'ADRs', count: adrs.length },
    { id: 'cedears', label: 'CEDEARs', count: cedears.length },
    { id: 'bonos-usd', label: 'Bonos en dólares', count: bondsUsd.length },
    { id: 'bonos-pesos', label: 'Bonos en pesos y CER', count: bondsPesos.length },
    { id: 'bonos-extranjeros', label: 'Bonos extranjeros', count: bondsForeign.length },
    { id: 'commodities', label: 'Commodities', count: commodities.length },
    { id: 'cripto-divisas', label: 'Cripto y divisas', count: criptoDivisas.length },
  ];

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Header Banner */}
      <PageHeader
        title="Acciones, bonos y commodities"
        subtitle="Cotizaciones de BYMA y Nueva York, con curvas de rendimiento y análisis por activo."
      />

      {/* Merval Big Indices Header Cards */}
      <MervalIndicesHeader indices={data.indices} />

      {/* Main Asset Explorer Tabs */}
      <div ref={explorerRef} id="markets-explorer-section">
        <Card className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold flex items-center gap-2">
                <BarChart2 size={18} className="text-brand" />
                Todos los activos
              </h2>
              <p className="text-muted text-xs">
                Elegí un panel y tocá Análisis para ver la ficha de un activo.
              </p>
            </div>
          </div>

          <Tabs
            tabs={tabList}
            activeTab={activeTab}
            onChange={setActiveTab}
          />

          <div className="pt-2">
            {activeTab === 'curva-lecaps' && (
              <LecapsCurveView />
            )}

            {activeTab === 'panel-lider' && (
              <MarketAssetTable
                assets={panelLider}
                onOpenAnalysis={(ticker) => setSelectedAnalysisTicker(ticker)}
              />
            )}

            {activeTab === 'panel-general' && (
              <MarketAssetTable
                assets={panelGeneral}
                onOpenAnalysis={(ticker) => setSelectedAnalysisTicker(ticker)}
              />
            )}

            {activeTab === 'adrs' && (
              <MarketAssetTable
                assets={adrs}
                onOpenAnalysis={(ticker) => setSelectedAnalysisTicker(ticker)}
              />
            )}

            {activeTab === 'cedears' && (
              <MarketAssetTable
                assets={cedears}
                onOpenAnalysis={(ticker) => setSelectedAnalysisTicker(ticker)}
              />
            )}

            {activeTab === 'bonos-usd' && (
              <SovereignBondsCurveView onSelectBondDetail={onSelectBondDetail} />
            )}

            {activeTab === 'bonos-pesos' && (
              <CerBondsCurveView />
            )}

            {activeTab === 'bonos-extranjeros' && (
              <MarketAssetTable
                assets={bondsForeign}
                showBondMetrics={true}
                onOpenAnalysis={(ticker) => setSelectedAnalysisTicker(ticker)}
              />
            )}

            {activeTab === 'commodities' && (
              <MarketAssetTable
                assets={commodities}
                onOpenAnalysis={(ticker) => setSelectedAnalysisTicker(ticker)}
              />
            )}

            {activeTab === 'cripto-divisas' && (
              <MarketAssetTable
                assets={criptoDivisas}
                onOpenAnalysis={(ticker) => setSelectedAnalysisTicker(ticker)}
              />
            )}
          </div>
        </Card>
      </div>

      {/* Asset Analysis Modal */}
      <AssetAnalysisModal
        ticker={selectedAnalysisTicker}
        onClose={() => setSelectedAnalysisTicker(null)}
      />
    </div>
  );
};
