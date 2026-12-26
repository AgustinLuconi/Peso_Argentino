import React, { createContext, useContext, useState, useEffect } from 'react';
import { NavigationFeatureId } from '@core/ui/layout/SidebarNavigation';
import { Money, CurrencyCode } from '@core/domain/Money';
import { defaultStorage } from '@core/infrastructure/LocalStorageAdapter';
import { smartCache } from '@core/infrastructure/SmartCacheAdapter';
import { DollarType } from '@features/dashboard/domain/MarketQuote';
import { DolarApiQuoteRepository } from '@features/dashboard/infrastructure/DolarApiQuoteRepository';

export type DollarRates = Partial<Record<DollarType, number>>;

const quoteRepository = new DolarApiQuoteRepository();

export interface AppContextType {
  activeFeature: NavigationFeatureId;
  setActiveFeature: (feature: NavigationFeatureId) => void;
  activeSubItem: string | null;
  setActiveSubItem: (subItem: string | null) => void;
  navigateTo: (feature: NavigationFeatureId, subItem?: string) => void;
  selectedBondTicker: string;
  setSelectedBondTicker: (ticker: string) => void;
  isRefreshing: boolean;
  refreshAllData: () => void;
  /** Sube en cada actualización manual; las vistas se vuelven a cargar con datos nuevos. */
  refreshVersion: number;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isConverterOpen: boolean;
  setIsConverterOpen: (open: boolean) => void;
  isAiModalOpen: boolean;
  setIsAiModalOpen: (open: boolean) => void;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  // Visualización monetaria (ARS / USD) y escalas
  displayCurrency: 'ARS' | 'USD';
  setDisplayCurrency: (currency: 'ARS' | 'USD') => void;
  toggleDisplayCurrency: () => void;
  /** Precio de venta de cada dólar. Falta el que no tiene cotización. */
  dollarRates: DollarRates;
  /** Dólar MEP, para convertir montos. 0 mientras no hay cotización. */
  referenceUsdRate: number;
  formatMoney: (amount: number, fromCurrency?: CurrencyCode, compact?: boolean) => string;
  getMoneyScale: (amount: number, currency?: CurrencyCode) => {
    formatted: string;
    scaleLabel: 'Billones' | 'Miles de Millones' | 'Millones' | 'Miles' | 'Unidades';
    compactValue: string;
    fullFormatted: string;
  };
}

const THEME_KEY = 'tema';

const getInitialTheme = (): 'light' | 'dark' => {
  const saved = defaultStorage.getItem<string>(THEME_KEY);
  if (saved === 'light' || saved === 'dark') return saved;
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

const AppContext = createContext<AppContextType | undefined>(undefined);

export const AppProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeFeature, setActiveFeature] = useState<NavigationFeatureId>('dashboard');
  const [activeSubItem, setActiveSubItem] = useState<string | null>(null);
  const [selectedBondTicker, setSelectedBondTicker] = useState<string>('AL30');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [isSearchOpen, setIsSearchOpen] = useState<boolean>(false);
  const [isConverterOpen, setIsConverterOpen] = useState<boolean>(false);
  const [isAiModalOpen, setIsAiModalOpen] = useState<boolean>(false);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [theme, setTheme] = useState<'light' | 'dark'>(getInitialTheme);

  // Estado de moneda global (Pesos ARS o Dólares USD)
  const [displayCurrency, setDisplayCurrency] = useState<'ARS' | 'USD'>('ARS');
  const [dollarRates, setDollarRates] = useState<DollarRates>({});
  const referenceUsdRate = dollarRates.mep ?? 0;

  useEffect(() => {
    let alive = true;
    const load = () =>
      quoteRepository
        .getDashboardMetrics()
        .then(({ quotes }) => alive && setDollarRates(Object.fromEntries(quotes.map((q) => [q.type, q.sellPrice.amount]))))
        .catch(() => undefined);
    load();
    const id = setInterval(load, 60_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [refreshVersion]);

  const navigateTo = (feature: NavigationFeatureId, subItem?: string) => {
    setActiveFeature(feature);
    setActiveSubItem(subItem || null);
    if (!subItem) window.scrollTo({ top: 0 });
  };

  const toggleDisplayCurrency = () => {
    setDisplayCurrency((prev) => (prev === 'ARS' ? 'USD' : 'ARS'));
  };

  // Helper para formatear valores respetando la moneda seleccionada y las escalas
  const formatMoney = (amount: number, fromCurrency: CurrencyCode = 'ARS', compact: boolean = true): string => {
    if (displayCurrency === fromCurrency || referenceUsdRate <= 0) {
      return Money.of(amount, fromCurrency).format({ compact });
    }
    // Convertir a la moneda de destino
    const converted = Money.convert(amount, fromCurrency, displayCurrency, referenceUsdRate);
    return converted.format({ compact });
  };

  const getMoneyScale = (amount: number, currency: CurrencyCode = displayCurrency) => {
    return Money.formatScale(amount, currency);
  };

  // Apply theme to document root
  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
      root.classList.remove('light');
    } else {
      root.classList.add('light');
      root.classList.remove('dark');
    }
  }, [theme]);

  const toggleTheme = () => {
    const next = theme === 'light' ? 'dark' : 'light';
    defaultStorage.setItem(THEME_KEY, next);
    setTheme(next);
  };

  const refreshAllData = () => {
    setIsRefreshing(true);
    smartCache.clear();
    setRefreshVersion((v) => v + 1);
    setTimeout(() => {
      setIsRefreshing(false);
    }, 600);
  };

  return (
    <AppContext.Provider
      value={{
        activeFeature,
        setActiveFeature,
        activeSubItem,
        setActiveSubItem,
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
        theme,
        toggleTheme,
        displayCurrency,
        setDisplayCurrency,
        toggleDisplayCurrency,
        dollarRates,
        referenceUsdRate,
        formatMoney,
        getMoneyScale,
      }}
    >
      {children}
    </AppContext.Provider>
  );
};

export const useApp = (): AppContextType => {
  const context = useContext(AppContext);
  if (!context) {
    throw new Error('useApp must be used within an AppProvider');
  }
  return context;
};
