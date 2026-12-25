import React, { useEffect, useRef, useState } from 'react';
import { Card } from '@core/ui/components/Card';
import { Loader } from '@core/ui/components/Loader';
import { LoadError } from '@core/ui/components/LoadError';
import { PageHeader } from '@core/ui/components/PageHeader';
import { Tabs } from '@core/ui/components/Tabs';
import { AssetCategory } from '../domain/MarketAsset';
import { AssetAnalysisModal } from './AssetAnalysisModal';
import { LecapsPanel } from './LecapsCurveView';
import { MarketAssetTable } from './MarketAssetTable';
import { MervalIndicesHeader } from './MervalIndicesHeader';
import { SovereignBondsCurveView } from './SovereignBondsCurveView';
import { useMarkets } from './useMarkets';

type TabId = AssetCategory | 'lecaps';

const TABS = [
  { id: 'panel-lider', label: 'Panel líder' },
  { id: 'panel-general', label: 'Panel general' },
  { id: 'cedears', label: 'CEDEARs' },
  { id: 'adrs', label: 'En Estados Unidos' },
  { id: 'bonos-usd', label: 'Bonos en dólares' },
  { id: 'lecaps', label: 'Lecaps' },
  { id: 'bonos-pesos', label: 'Bonos CER' },
  { id: 'commodities', label: 'Commodities' },
  { id: 'bonos-extranjeros', label: 'Bonos extranjeros' },
  { id: 'cripto-divisas', label: 'Cripto y divisas' },
] as const satisfies readonly { id: TabId; label: string }[];

const NOTES: Partial<Record<TabId, string>> = {
  'cripto-divisas': 'De las monedas mostramos solo el precio: DolarApi no publica cuánto variaron.',
  'bonos-pesos':
    'Ajustan por inflación (CER). Todavía no calculamos su tasa real, así que mostramos precio y variaciones. El TX28 y el DICP devuelven capital en cuotas: parte de la baja de su precio se debe a eso, no a una pérdida.',
  commodities: 'Los granos cotizan en centavos por bushel en Chicago; los pasamos a dólares por tonelada.',
};

export const MarketsView: React.FC<{
  onSelectBondDetail?: (ticker: string) => void;
  activeSubItem?: string | null;
}> = ({ onSelectBondDetail, activeSubItem }) => {
  const { data, hasFailed, retry } = useMarkets();
  const [activeTab, setActiveTab] = useState<TabId>('panel-lider');
  const [analysisTicker, setAnalysisTicker] = useState<string | null>(null);
  const explorerRef = useRef<HTMLDivElement>(null);
  const isReady = data !== null;

  // Enlaces directos desde el menú y el buscador
  useEffect(() => {
    const tab = TABS.find((t) => t.id === activeSubItem);
    if (!tab) return;
    setActiveTab(tab.id);
    if (isReady) explorerRef.current?.scrollIntoView();
  }, [activeSubItem, isReady]);

  if (!data) {
    return hasFailed ? (
      <LoadError
        title="No pudimos traer las cotizaciones"
        detail="El servidor no respondió. Si estuvo un rato sin uso, puede tardar un minuto en despertarse."
        onRetry={retry}
      />
    ) : (
      <Loader label="Buscando las cotizaciones" />
    );
  }

  const assets = data.assets.filter((a) => a.category === activeTab && a.tem === undefined);

  return (
    <div className="space-y-6 animate-page-enter">
      <PageHeader
        title="Acciones, bonos y commodities"
        subtitle="Precios de la bolsa argentina y de Nueva York. Tocá un activo para ver su ficha."
      />

      <MervalIndicesHeader indices={data.indices} />

      <div ref={explorerRef}>
        <Card className="space-y-5">
          <Tabs
            tabs={[...TABS]}
            activeTab={activeTab}
            onChange={(id) => setActiveTab(TABS.find((t) => t.id === id)?.id ?? 'panel-lider')}
          />
          {data.pendingHistory > 0 && (
            <p role="status" className="num text-[13px] text-muted">
              Descargando el historial de {data.pendingHistory} activos. Las variaciones de 30 días y 1 año aparecen solas
              en unos minutos.
            </p>
          )}
          {activeTab === 'lecaps' ? (
            <LecapsPanel assets={data.assets} />
          ) : activeTab === 'bonos-usd' ? (
            <SovereignBondsCurveView bonds={assets} onSelect={setAnalysisTicker} onOpenBond={onSelectBondDetail} />
          ) : (
            <MarketAssetTable key={activeTab} assets={assets} onSelect={setAnalysisTicker} exportName={activeTab} />
          )}
          {NOTES[activeTab] && <p className="text-[13px] text-muted max-w-[75ch]">{NOTES[activeTab]}</p>}
        </Card>
        <p className="mt-3 text-[13px] text-muted max-w-[90ch]">
          Los precios tienen demora y no sirven para operar. Debajo de cada uno figura su fuente. data912 no informa la hora
          de la operación: la que ves es la de nuestra consulta.
        </p>
      </div>

      <AssetAnalysisModal ticker={analysisTicker} onClose={() => setAnalysisTicker(null)} />
    </div>
  );
};
