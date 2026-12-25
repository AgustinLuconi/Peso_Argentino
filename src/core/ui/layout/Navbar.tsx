import React from 'react';
import { ArrowRightLeft, Keyboard, Moon, RefreshCw, Search, Sparkles, Sun } from 'lucide-react';
import { useApp } from '@app/providers/AppContext';
import { Segmented } from '../components/Segmented';
import { Brand } from './SidebarNavigation';

export interface NavbarProps {
  onRefreshData: () => void;
  isRefreshing: boolean;
  onSearchClick?: () => void;
  onOpenShortcuts?: () => void;
}

const CURRENCIES = [
  { id: 'ARS', label: 'ARS' },
  { id: 'USD', label: 'USD' },
] as const;

const ICON_BUTTON =
  'h-9 w-9 inline-flex items-center justify-center rounded-lg text-muted hover:text-ink hover:bg-sunken shrink-0';

export const Navbar: React.FC<NavbarProps> = ({ onRefreshData, isRefreshing, onSearchClick, onOpenShortcuts }) => {
  const { theme, toggleTheme, setIsConverterOpen, setIsAiModalOpen, displayCurrency, setDisplayCurrency, navigateTo } =
    useApp();

  return (
    <div className="h-14 sm:h-16 px-4 sm:px-6 lg:px-8 flex items-center gap-1 sm:gap-2 bg-card border-b border-line">
      <Brand onClick={() => navigateTo('dashboard')} className="lg:hidden mr-auto [&>span]:hidden xs:[&>span]:inline" />

      <button
        onClick={onSearchClick}
        className="hidden md:flex items-center gap-2.5 h-9 w-full max-w-sm mr-auto px-3 rounded-lg border border-line bg-sunken text-[13px] text-faint hover:border-faint"
      >
        <Search size={15} />
        Buscar activo, sección o calcular
        <kbd className="ml-auto font-sans text-xs">Ctrl K</kbd>
      </button>
      <button onClick={onSearchClick} className={`${ICON_BUTTON} md:hidden`} aria-label="Buscar">
        <Search size={18} />
      </button>

      <Segmented options={CURRENCIES} value={displayCurrency} onChange={setDisplayCurrency} label="Moneda de los montos" />

      <button
        onClick={() => setIsConverterOpen(true)}
        className={`${ICON_BUTTON} hidden sm:inline-flex`}
        aria-label="Conversor de monedas"
        title="Conversor de monedas"
      >
        <ArrowRightLeft size={17} />
      </button>
      <button
        onClick={() => setIsAiModalOpen(true)}
        className={ICON_BUTTON}
        aria-label="Copiloto financiero con IA"
        title="Copiloto financiero con IA (Ctrl J)"
      >
        <Sparkles size={17} />
      </button>
      <button
        onClick={onOpenShortcuts}
        className={`${ICON_BUTTON} hidden xl:inline-flex`}
        aria-label="Atajos de teclado"
        title="Atajos de teclado (?)"
      >
        <Keyboard size={18} />
      </button>
      <button
        onClick={toggleTheme}
        className={ICON_BUTTON}
        aria-label={theme === 'light' ? 'Usar tema oscuro' : 'Usar tema claro'}
        title={theme === 'light' ? 'Usar tema oscuro' : 'Usar tema claro'}
      >
        {theme === 'light' ? <Moon size={17} /> : <Sun size={17} />}
      </button>
      <button
        onClick={onRefreshData}
        disabled={isRefreshing}
        className={ICON_BUTTON}
        aria-label="Actualizar datos"
        title="Actualizar datos"
      >
        <RefreshCw size={16} className={isRefreshing ? 'animate-spin' : ''} />
      </button>
    </div>
  );
};
