import React from 'react';
import { Banknote, CandlestickChart, Landmark, Menu, Newspaper } from 'lucide-react';
import { clsx } from 'clsx';
import { NavigationFeatureId } from './SidebarNavigation';

const ITEMS = [
  { id: 'dashboard', label: 'Dólar', icon: Banknote },
  { id: 'markets', label: 'Mercado', icon: CandlestickChart },
  { id: 'institutional-stats', label: 'BCRA', icon: Landmark },
  { id: 'news-intelligence', label: 'Noticias', icon: Newspaper },
] as const satisfies readonly { id: NavigationFeatureId; label: string; icon: unknown }[];

/** Accesos principales al alcance del pulgar. El resto está en Menú. */
export const MobileTabBar: React.FC<{
  readonly activeFeature: NavigationFeatureId;
  readonly onSelect: (id: NavigationFeatureId) => void;
  readonly onOpenMenu: () => void;
}> = ({ activeFeature, onSelect, onOpenMenu }) => {
  const index = ITEMS.findIndex((i) => i.id === activeFeature);
  const position = index === -1 ? ITEMS.length : index;
  const item = 'flex-1 flex flex-col items-center justify-center gap-1 text-[11px] font-medium';

  return (
    <nav
      aria-label="Accesos principales"
      className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-card border-t border-line pb-[env(safe-area-inset-bottom)]"
    >
      <span
        aria-hidden
        className="absolute top-0 left-0 w-1/5 h-0.5 bg-brand transition-transform duration-300 ease-out"
        style={{ transform: `translateX(${position * 100}%)` }}
      />
      <div className="flex h-14">
        {ITEMS.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => onSelect(id)}
            aria-current={id === activeFeature ? 'page' : undefined}
            className={clsx(item, id === activeFeature ? 'text-brand' : 'text-muted')}
          >
            <Icon size={20} />
            {label}
          </button>
        ))}
        <button onClick={onOpenMenu} className={clsx(item, index === -1 ? 'text-brand' : 'text-muted')}>
          <Menu size={20} />
          Menú
        </button>
      </div>
    </nav>
  );
};
