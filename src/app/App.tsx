import React, { useEffect, useState } from 'react';
import { MainLayout } from '@core/ui/layout/MainLayout';
import { useApp } from './providers/AppContext';
import { DashboardView } from '@features/dashboard/presentation/DashboardView';
import { MarketsView } from '@features/markets/presentation/MarketsView';
import { LecapsCurveView } from '@features/markets/presentation/LecapsCurveView';
import { BondDetailView } from '@features/bond-detail/presentation/BondDetailView';
import { InstitutionalStatsView } from '@features/institutional-stats/presentation/InstitutionalStatsView';
import { PoliticalAnalysisView } from '@features/political-analysis/presentation/PoliticalAnalysisView';
import { NewsIntelligenceView } from '@features/news-intelligence/presentation/NewsIntelligenceView';
import { FinancialToolsView } from '@features/financial-tools/presentation/FinancialToolsView';
import { QuickCurrencyConverter } from '@core/ui/components/QuickCurrencyConverter';
import { CopilotModal } from '@features/copilot/presentation/CopilotModal';
import { DataSourcesView } from '@features/data-sources/presentation/DataSourcesView';
import { CommandPaletteModal } from '@core/ui/components/CommandPaletteModal';
import { KeyboardShortcutsModal } from '@core/ui/components/KeyboardShortcutsModal';
import { ErrorBoundary } from '@core/ui/components/ErrorBoundary';

export const App: React.FC = () => {
  const {
    activeFeature,
    activeSubItem,
    navigateTo,
    selectedBondTicker,
    setSelectedBondTicker,
    isRefreshing,
    refreshAllData,
    refreshVersion,
    isSearchOpen,
    setIsSearchOpen,
    isConverterOpen,
    setIsConverterOpen,
    isAiModalOpen,
    setIsAiModalOpen,
    displayCurrency,
    setDisplayCurrency,
  } = useApp();

  const [isShortcutsOpen, setIsShortcutsOpen] = useState(false);

  // Global Keyboard Shortcuts (⌘K, ⌘J, ⌘U, ?, 1-7)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const isInput =
        document.activeElement?.tagName === 'INPUT' ||
        document.activeElement?.tagName === 'TEXTAREA' ||
        (document.activeElement as HTMLElement)?.isContentEditable;

      // ⌘K / Ctrl+K -> Command Palette y Quick Calculator
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setIsSearchOpen(true);
        return;
      }

      // ⌘J / Ctrl+J -> AI Copilot
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'j') {
        e.preventDefault();
        setIsAiModalOpen(true);
        return;
      }

      // ⌘U / Ctrl+U -> Toggle Currency ARS/USD
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'u') {
        e.preventDefault();
        setDisplayCurrency(displayCurrency === 'ARS' ? 'USD' : 'ARS');
        return;
      }

      // Single-key shortcuts when not typing in an input
      if (!isInput && !e.metaKey && !e.ctrlKey && !e.altKey) {
        if (e.key === '?' || (e.shiftKey && e.key === '/')) {
          e.preventDefault();
          setIsShortcutsOpen(true);
        } else if (e.key === '1') {
          navigateTo('dashboard');
        } else if (e.key === '2') {
          navigateTo('markets');
        } else if (e.key === '3') {
          navigateTo('lecaps-curve');
        } else if (e.key === '4') {
          navigateTo('bond-detail');
        } else if (e.key === '5') {
          navigateTo('institutional-stats');
        } else if (e.key === '6') {
          navigateTo('political-analysis');
        } else if (e.key === '7') {
          navigateTo('news-intelligence');
        } else if (e.key === '8') {
          navigateTo('financial-tools');
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setIsSearchOpen, setIsAiModalOpen, displayCurrency, setDisplayCurrency, navigateTo]);

  return (
    <MainLayout
      activeFeature={activeFeature}
      activeSubItem={activeSubItem}
      onSelectFeature={(feature, sub) => navigateTo(feature, sub)}
      onRefreshData={refreshAllData}
      isRefreshing={isRefreshing}
      refreshVersion={refreshVersion}
      onSearchClick={() => setIsSearchOpen(true)}
      onOpenShortcuts={() => setIsShortcutsOpen(true)}
    >
      {/* Route Switcher wrapped in ErrorBoundary */}
      <ErrorBoundary
        key={`${activeFeature}-${refreshVersion}`}
        fallbackTitle="No pudimos mostrar esta sección"
        fallbackDescription="Los datos llegaron incompletos. Volvé a intentar o seguí en otra sección."
      >
        {activeFeature === 'dashboard' && (
          <DashboardView activeSubItem={activeSubItem} />
        )}

        {activeFeature === 'markets' && (
          <MarketsView
            activeSubItem={activeSubItem}
            onSelectBondDetail={(ticker) => {
              setSelectedBondTicker(ticker);
              navigateTo('bond-detail');
            }}
          />
        )}

        {activeFeature === 'lecaps-curve' && (
          <LecapsCurveView />
        )}

        {activeFeature === 'bond-detail' && (
          <BondDetailView
            initialTicker={selectedBondTicker}
            activeSubItem={activeSubItem}
            onBackToMarkets={() => navigateTo('markets', 'bonos-usd')}
          />
        )}

        {activeFeature === 'institutional-stats' && (
          <InstitutionalStatsView activeSubItem={activeSubItem} />
        )}

        {activeFeature === 'political-analysis' && (
          <PoliticalAnalysisView activeSubItem={activeSubItem} />
        )}

        {activeFeature === 'news-intelligence' && (
          <NewsIntelligenceView />
        )}

        {activeFeature === 'financial-tools' && (
          <FinancialToolsView activeSubItem={activeSubItem} />
        )}

        {activeFeature === 'data-sources' && (
          <DataSourcesView />
        )}
      </ErrorBoundary>

      <CopilotModal
        isOpen={isAiModalOpen}
        onClose={() => setIsAiModalOpen(false)}
      />

      {/* Quick Currency Converter Modal */}
      <QuickCurrencyConverter
        isOpen={isConverterOpen}
        onClose={() => setIsConverterOpen(false)}
      />

      {/* Advanced Command Palette y Quick Calculator Modal (⌘K) */}
      <CommandPaletteModal
        isOpen={isSearchOpen}
        onClose={() => setIsSearchOpen(false)}
        onNavigate={(feature, sub) => navigateTo(feature, sub)}
        onOpenAiCopilot={() => setIsAiModalOpen(true)}
        onOpenConverter={() => setIsConverterOpen(true)}
      />

      {/* Keyboard Shortcuts Cheat Sheet Modal (?) */}
      <KeyboardShortcutsModal
        isOpen={isShortcutsOpen}
        onClose={() => setIsShortcutsOpen(false)}
      />
    </MainLayout>
  );
};
