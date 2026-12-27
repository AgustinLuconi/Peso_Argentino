import React, { useState } from 'react';
import { LiveTickerTape } from '../components/LiveTickerTape';
import { Navbar } from './Navbar';
import { SidebarNavigation, NavigationFeatureId } from './SidebarNavigation';
import { MobileTabBar } from './MobileTabBar';
import { Footer } from './Footer';

export interface MainLayoutProps {
  children: React.ReactNode;
  activeFeature: NavigationFeatureId;
  activeSubItem?: string | null;
  onSelectFeature: (featureId: NavigationFeatureId, subItemId?: string) => void;
  onRefreshData: () => void;
  isRefreshing: boolean;
  refreshVersion: number;
  onSearchClick?: () => void;
  onOpenShortcuts?: () => void;
}

export const MainLayout: React.FC<MainLayoutProps> = ({
  children,
  activeFeature,
  activeSubItem,
  onSelectFeature,
  onRefreshData,
  isRefreshing,
  refreshVersion,
  onSearchClick,
  onOpenShortcuts,
}) => {
  const [isMenuOpen, setIsMenuOpen] = useState(false);

  return (
    <div className="min-h-dvh lg:flex">
      <SidebarNavigation
        activeFeature={activeFeature}
        activeSubItem={activeSubItem}
        onSelectFeature={onSelectFeature}
        isOpen={isMenuOpen}
        onClose={() => setIsMenuOpen(false)}
      />

      <div className="flex-1 min-w-0 flex flex-col">
        <div className="sticky top-0 z-20">
          <Navbar
            onRefreshData={onRefreshData}
            isRefreshing={isRefreshing}
            onSearchClick={onSearchClick}
            onOpenShortcuts={onOpenShortcuts}
          />
        </div>
        <LiveTickerTape refreshVersion={refreshVersion} />

        <main className="flex-1 w-full max-w-[1600px] mx-auto px-4 sm:px-6 lg:px-8 py-5 sm:py-6">{children}</main>

        <Footer onShowSources={() => onSelectFeature('data-sources')} />
      </div>

      <MobileTabBar
        activeFeature={activeFeature}
        onSelect={onSelectFeature}
        onOpenMenu={() => setIsMenuOpen(true)}
      />
    </div>
  );
};
