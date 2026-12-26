import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  Banknote,
  Calculator,
  CandlestickChart,
  Landmark,
  Newspaper,
  Receipt,
  Scale,
  TrendingUp,
  X,
} from 'lucide-react';
import { clsx } from 'clsx';
import { ConnectionStatus } from '../components/ConnectionStatus';

export type NavigationFeatureId =
  | 'dashboard'
  | 'markets'
  | 'lecaps-curve'
  | 'bond-detail'
  | 'institutional-stats'
  | 'political-analysis'
  | 'news-intelligence'
  | 'financial-tools';

export interface SidebarNavigationProps {
  activeFeature: NavigationFeatureId;
  activeSubItem?: string | null;
  onSelectFeature: (featureId: NavigationFeatureId, subItemId?: string) => void;
  isOpen: boolean;
  onClose: () => void;
}

interface NavItem {
  readonly id: NavigationFeatureId;
  readonly label: string;
  readonly icon: React.ReactNode;
  /** Los id deben coincidir con los que cada vista entiende en `activeSubItem`. */
  readonly sections: readonly { readonly id: string; readonly label: string }[];
}

interface NavGroup {
  readonly title: string;
  readonly items: readonly NavItem[];
}

const NAV_GROUPS: readonly NavGroup[] = [
  {
    title: 'Mercado',
    items: [
      {
        id: 'dashboard',
        label: 'Dólar y brecha',
        icon: <Banknote size={18} />,
        sections: [
          { id: 'quotes', label: 'Cotizaciones' },
          { id: 'macro', label: 'Indicadores macro' },
          { id: 'breach', label: 'Historia de la brecha' },
        ],
      },
      {
        id: 'markets',
        label: 'Acciones y bonos',
        icon: <CandlestickChart size={18} />,
        sections: [
          { id: 'panel-lider', label: 'Panel líder' },
          { id: 'panel-general', label: 'Panel general' },
          { id: 'cedears', label: 'CEDEARs' },
          { id: 'adrs', label: 'ADRs en Nueva York' },
          { id: 'bonos-usd', label: 'Bonos en dólares' },
          { id: 'bonos-pesos', label: 'Bonos en pesos y CER' },
          { id: 'commodities', label: 'Commodities' },
        ],
      },
      { id: 'lecaps-curve', label: 'Lecaps y Boncaps', icon: <TrendingUp size={18} />, sections: [] },
      {
        id: 'bond-detail',
        label: 'Calculadora de bonos',
        icon: <Receipt size={18} />,
        sections: [
          { id: 'calc', label: 'Calculadora de TIR' },
          { id: 'waterfall', label: 'Paridad y canje' },
          { id: 'schedule', label: 'Cronograma de pagos' },
        ],
      },
    ],
  },
  {
    title: 'Economía y política',
    items: [
      {
        id: 'institutional-stats',
        label: 'Banco Central',
        icon: <Landmark size={18} />,
        sections: [
          { id: 'balance', label: 'Balance' },
          { id: 'series', label: 'Series históricas' },
          { id: 'carry', label: 'Carry trade' },
          { id: 'rates', label: 'Tasas de interés' },
        ],
      },
      {
        id: 'political-analysis',
        label: 'Política y leyes',
        icon: <Scale size={18} />,
        sections: [
          { id: 'radar', label: 'Riesgo político' },
          { id: 'rigi', label: 'Inversiones RIGI' },
          { id: 'laws', label: 'Leyes y decretos' },
        ],
      },
      {
        id: 'news-intelligence',
        label: 'Noticias',
        icon: <Newspaper size={18} />,
        sections: [],
      },
    ],
  },
  {
    title: 'Herramientas',
    items: [
      {
        id: 'financial-tools',
        label: 'Calculadoras',
        icon: <Calculator size={18} />,
        sections: [
          { id: 'arbitrage', label: 'Arbitraje de dólares' },
          { id: 'real-rate', label: 'Tasa real' },
          { id: 'dossier', label: 'Exportar informe' },
        ],
      },
    ],
  },
];

export const Brand: React.FC<{ onClick: () => void; className?: string }> = ({ onClick, className }) => (
  <button type="button" onClick={onClick} aria-label="Ir al inicio" className={clsx('flex items-center gap-2.5', className)}>
    <img src="/favicon.svg" alt="" className="w-9 h-9 shrink-0" />
    <span className="text-[17px] font-extrabold tracking-tight whitespace-nowrap">PESO ARGENTINO</span>
  </button>
);

export const SidebarNavigation: React.FC<SidebarNavigationProps> = ({
  activeFeature,
  activeSubItem,
  onSelectFeature,
  isOpen,
  onClose,
}) => {
  const navRef = useRef<HTMLElement>(null);
  const [marker, setMarker] = useState<{ top: number; height: number } | null>(null);

  // La marca activa se desliza hasta el módulo elegido
  useLayoutEffect(() => {
    const nav = navRef.current;
    if (!nav) return;
    const measure = () => {
      const el = nav.querySelector<HTMLElement>('[aria-current="page"]');
      if (el) setMarker({ top: el.offsetTop, height: el.offsetHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(nav);
    return () => ro.disconnect();
  }, [activeFeature]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  const go = (id: NavigationFeatureId, section?: string) => {
    onSelectFeature(id, section);
    onClose();
  };

  return (
    <>
      {isOpen && <div className="fixed inset-0 z-50 bg-navy/60 animate-scrim lg:hidden" onClick={onClose} />}

      <aside
        className={clsx(
          'fixed lg:sticky inset-y-0 left-0 top-0 z-50 lg:z-30 h-dvh w-[17rem] lg:w-60 shrink-0 bg-navy text-white flex flex-col transition-[transform,visibility] duration-300 ease-out',
          isOpen ? 'translate-x-0' : '-translate-x-full invisible lg:visible lg:translate-x-0'
        )}
      >
        <div className="flex items-center justify-between px-4 h-16 shrink-0">
          <Brand onClick={() => go('dashboard')} />
          <button onClick={onClose} className="lg:hidden p-2 rounded-lg text-white/70 hover:text-white" aria-label="Cerrar menú">
            <X size={20} />
          </button>
        </div>

        <nav ref={navRef} aria-label="Secciones" className="relative flex-1 overflow-y-auto no-scrollbar px-2 pb-4">
          {marker && (
            <span
              aria-hidden
              className="absolute left-2 right-2 top-0 rounded-lg bg-white/10 transition-transform duration-300 ease-out"
              style={{ height: marker.height, transform: `translateY(${marker.top}px)` }}
            />
          )}
          {NAV_GROUPS.map((group) => (
            <div key={group.title} className="pt-4 first:pt-1">
              <h2 className="px-3 pb-1.5 text-xs font-medium text-white/50">{group.title}</h2>
              <ul>
                {group.items.map((item) => {
                  const active = item.id === activeFeature;
                  return (
                    <li key={item.id}>
                      <button
                        onClick={() => go(item.id)}
                        aria-current={active ? 'page' : undefined}
                        className={clsx(
                          'relative w-full h-10 px-3 rounded-lg flex items-center gap-3 text-sm text-left',
                          active ? 'text-white font-medium' : 'text-white/70 hover:text-white'
                        )}
                      >
                        <span className={active ? 'text-[#7cbee9]' : ''}>{item.icon}</span>
                        {item.label}
                      </button>
                      {item.sections.length > 0 && (
                        <div className={clsx('accordion-content-wrapper', active && 'is-open')}>
                          <ul className="accordion-content-inner ml-[1.3rem] border-l border-white/15">
                            {item.sections.map((s) => (
                              <li key={s.id}>
                                <button
                                  onClick={() => go(item.id, s.id)}
                                  className={clsx(
                                    'w-full py-1.5 pl-5 pr-2 text-left text-[13px]',
                                    active && activeSubItem === s.id ? 'text-[#7cbee9]' : 'text-white/60 hover:text-white'
                                  )}
                                >
                                  {s.label}
                                </button>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="p-4 border-t border-white/10">
          <ConnectionStatus />
        </div>
      </aside>
    </>
  );
};
