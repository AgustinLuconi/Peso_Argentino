import React, { useState, useMemo, useEffect } from 'react';
import {
  Search,
  ArrowRight,
  TrendingUp,
  LayoutDashboard,
  Landmark,
  Scale,
  Database,
  Newspaper,
  Calculator,
  Layers,
  ArrowRightLeft,
  Sparkles,
  Sun,
  Moon,
  DollarSign,
  Zap,
} from 'lucide-react';
import { useApp } from '@app/providers/AppContext';
import { NavigationFeatureId } from '../layout/SidebarNavigation';

export interface CommandPaletteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onNavigate: (feature: NavigationFeatureId, subItem?: string) => void;
  onOpenAiCopilot: () => void;
  onOpenConverter: () => void;
}

interface CommandItem {
  id: string;
  title: string;
  category: 'Sección' | 'Activo' | 'Acción';
  icon: React.ReactNode;
  badge?: string;
  keywords: string;
  action: () => void;
}

const RATE_KINDS = ['blue', 'mep', 'ccl', 'oficial'] as const;

export const CommandPaletteModal: React.FC<CommandPaletteModalProps> = ({
  isOpen,
  onClose,
  onNavigate,
  onOpenAiCopilot,
  onOpenConverter,
}) => {
  const { theme, toggleTheme, displayCurrency, setDisplayCurrency, dollarRates } = useApp();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);

  // Evaluador de expresiones matemáticas / conversiones rápidas
  const calculatedResult = useMemo(() => {
    const trimmed = query.trim().toLowerCase();
    if (!trimmed) return null;

    // Detectar patrones de conversión tipo: "1000 usd", "100 usd a mep", "50000 ars a usd"
    const usdMatch = trimmed.match(/^(\d+(?:[.,]\d+)?)\s*(?:usd|dolares|u\$s|\$usd)(?:\s*(?:a|to|en)?\s*(blue|mep|ccl|oficial))?$/);
    if (usdMatch) {
      const amount = parseFloat(usdMatch[1].replace(',', '.'));
      const kind = RATE_KINDS.find((k) => k === usdMatch[2]) ?? 'mep';
      const rate = dollarRates[kind];
      if (!rate) return null;

      const convertedArs = amount * rate;
      return {
        type: 'conversion',
        title: `Conversión: US$ ${amount.toLocaleString('es-AR')} × $${rate.toLocaleString('es-AR', { maximumFractionDigits: 2 })}`,
        result: `$${convertedArs.toLocaleString('es-AR', { maximumFractionDigits: 2 })} ARS`,
        subtitle: `Cotización utilizada: Dólar ${kind.toUpperCase()} ($${rate.toLocaleString('es-AR', { maximumFractionDigits: 2 })})`,
      };
    }

    // Detectar cálculo matemático básico: ej: "5000 * 1350" o "1000000 / 1380"
    const mathMatch = trimmed.match(/^(\d+(?:[.,]\d+)?)\s*([\+\-\*\/])\s*(\d+(?:[.,]\d+)?)$/);
    if (mathMatch) {
      const a = parseFloat(mathMatch[1].replace(',', '.'));
      const op = mathMatch[2];
      const b = parseFloat(mathMatch[3].replace(',', '.'));
      let res = 0;
      if (op === '+') res = a + b;
      else if (op === '-') res = a - b;
      else if (op === '*') res = a * b;
      else if (op === '/' && b !== 0) res = a / b;

      return {
        type: 'math',
        title: `Cálculo: ${a} ${op} ${b}`,
        result: `${res.toLocaleString('es-AR', { maximumFractionDigits: 4 })}`,
        subtitle: 'Resultado de la operación matemática instantánea',
      };
    }

    return null;
  }, [query, dollarRates]);

  const allItems: CommandItem[] = useMemo(() => {
    return [
      // Herramientas y Acciones
      {
        id: 'toggle-currency',
        title: `Ver montos en ${displayCurrency === 'ARS' ? 'dólares' : 'pesos'}`,
        category: 'Acción',
        icon: <DollarSign size={16} className="text-brand" />,
        badge: 'Ctrl U',
        keywords: 'moneda divisa dolares pesos usd ars toggle switch',
        action: () => setDisplayCurrency(displayCurrency === 'ARS' ? 'USD' : 'ARS'),
      },
      {
        id: 'toggle-theme',
        title: `Usar tema ${theme === 'dark' ? 'claro' : 'oscuro'}`,
        category: 'Acción',
        icon: theme === 'dark' ? <Sun size={16} className="text-warn" /> : <Moon size={16} className="text-ink" />,
        keywords: 'tema modo oscuro claro dark light theme color',
        action: toggleTheme,
      },
      {
        id: 'copilot-ai',
        title: 'Abrir el copiloto con IA',
        category: 'Acción',
        icon: <Sparkles size={16} className="text-brand" />,
        badge: 'Ctrl J',
        keywords: 'copiloto ia inteligencia artificial gemini chat preguntas dudas',
        action: onOpenAiCopilot,
      },
      {
        id: 'converter-modal',
        title: 'Convertir monedas',
        category: 'Acción',
        icon: <ArrowRightLeft size={16} className="text-brand" />,
        keywords: 'conversor divisas cambio dolar mep blue ccl oficial calculo',
        action: onOpenConverter,
      },

      // Navegación a Módulos
      {
        id: 'nav-dashboard',
        title: 'Dólar y brecha',
        category: 'Sección',
        icon: <LayoutDashboard size={16} className="text-brand" />,
        badge: 'Tecla 1',
        keywords: 'dashboard inicio dolar blue mep ccl oficial cotizaciones brecha macro reservas bcra',
        action: () => onNavigate('dashboard'),
      },
      {
        id: 'nav-markets',
        title: 'Acciones y bonos',
        category: 'Sección',
        icon: <TrendingUp size={16} className="text-brand" />,
        badge: 'Tecla 2',
        keywords: 'mercados renta fija merval byma acciones bonos soberanos cedears adrs commodities',
        action: () => onNavigate('markets'),
      },
      {
        id: 'nav-lecaps',
        title: 'Lecaps y Boncaps',
        category: 'Sección',
        icon: <Layers size={16} className="text-warn" />,
        badge: 'Tecla 3',
        keywords: 'curva lecaps boncaps letras tesoro tasa fija etti tem tna tea carry',
        action: () => onNavigate('lecaps-curve'),
      },
      {
        id: 'nav-al30',
        title: 'Calculadora de bonos',
        category: 'Sección',
        icon: <Calculator size={16} className="text-brand" />,
        badge: 'Tecla 4',
        keywords: 'bono al30 al30d al30c gd30 tir paridad calculadora cupones amortizacion cash flow',
        action: () => onNavigate('bond-detail'),
      },
      {
        id: 'nav-stats',
        title: 'Banco Central',
        category: 'Sección',
        icon: <Landmark size={16} className="text-brand" />,
        badge: 'Tecla 5',
        keywords: 'estadisticas bcra balance reservas base monetaria carry trade simulador tasas plazos fijos lefis',
        action: () => onNavigate('institutional-stats'),
      },
      {
        id: 'nav-political',
        title: 'Política y leyes',
        category: 'Sección',
        icon: <Scale size={16} className="text-down" />,
        badge: 'Tecla 6',
        keywords: 'politica congreso votaciones senado diputados rigi leyes decretos dnu',
        action: () => onNavigate('political-analysis'),
      },
      {
        id: 'nav-news',
        title: 'Noticias',
        category: 'Sección',
        icon: <Newspaper size={16} className="text-warn" />,
        badge: 'Tecla 7',
        keywords: 'noticias titulares economia diarios medios ambito infobae iprofesional la nacion',
        action: () => onNavigate('news-intelligence'),
      },
      {
        id: 'nav-sources',
        title: 'Fuentes de datos',
        category: 'Sección',
        icon: <Database size={16} className="text-muted" />,
        badge: 'Estado',
        keywords: 'fuentes datos origen estado bcra dolarapi argentinadatos data912 yahoo',
        action: () => onNavigate('data-sources'),
      },

      // Activos Específicos
      {
        id: 'asset-al30',
        title: 'Bono Soberano AL30 (Bono República Argentina USD 2030)',
        category: 'Activo',
        icon: <TrendingUp size={16} className="text-brand" />,
        badge: 'Bono en dólares',
        keywords: 'al30 al30d bono soberano dolares',
        action: () => onNavigate('bond-detail'),
      },
      {
        id: 'asset-gd30',
        title: 'Bono Global GD30 (Ley Nueva York USD 2030)',
        category: 'Activo',
        icon: <TrendingUp size={16} className="text-brand" />,
        badge: 'Ley Nueva York',
        keywords: 'gd30 gd30d ley extranjera bono',
        action: () => onNavigate('markets', 'bonos-usd'),
      },
      {
        id: 'asset-lecaps',
        title: 'Letras del Tesoro a tasa fija',
        category: 'Activo',
        icon: <Layers size={16} className="text-warn" />,
        badge: 'Lecap',
        keywords: 'lecap boncap letra tesoro',
        action: () => onNavigate('lecaps-curve'),
      },
      {
        id: 'asset-ggal',
        title: 'Grupo Financiero Galicia (GGAL / BYMA)',
        category: 'Activo',
        icon: <TrendingUp size={16} className="text-brand" />,
        badge: 'Merval',
        keywords: 'ggal galicia banco merval byma',
        action: () => onNavigate('markets', 'panel-lider'),
      },
      {
        id: 'asset-ypfd',
        title: 'YPF S.A. (YPFD / BYMA)',
        category: 'Activo',
        icon: <TrendingUp size={16} className="text-brand" />,
        badge: 'Merval',
        keywords: 'ypfd ypf petroleo merval byma',
        action: () => onNavigate('markets', 'panel-lider'),
      },
    ];
  }, [displayCurrency, theme, toggleTheme, setDisplayCurrency, onNavigate, onOpenAiCopilot, onOpenConverter]);

  // Filtrado de items
  const filteredItems = useMemo(() => {
    if (!query.trim()) return allItems;
    const q = query.toLowerCase();
    return allItems.filter(
      (item) =>
        item.title.toLowerCase().includes(q) ||
        item.keywords.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q)
    );
  }, [query, allItems]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [query]);

  // Manejo de teclas de navegación (flecha arriba, flecha abajo, enter)
  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredItems.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (calculatedResult) {
        navigator.clipboard.writeText(calculatedResult.result);
        onClose();
      } else if (filteredItems[selectedIndex]) {
        filteredItems[selectedIndex].action();
        onClose();
      }
    }
  };

  // Escape cierra aunque el foco no esté en el buscador
  useEffect(() => {
    if (!isOpen) return;
    const onEscape = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-start justify-center pt-16 sm:pt-24 p-4 bg-navy/60 duration-150">
      <div className="bg-card border border-line rounded-3xl max-w-2xl w-full overflow-hidden animate-pop duration-150">
        {/* Search Input Bar */}
        <div className="relative p-4 border-b border-line flex items-center gap-3">
          <Search size={20} className="text-brand shrink-0" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Probá con AL30, 1500 usd a mep o 5000 * 1350"
            className="w-full bg-transparent text-sm sm:text-base text-ink placeholder-muted focus:outline-none"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-xs num text-muted hover:text-ink px-2 py-0.5 rounded bg-sunken"
            >
              Borrar
            </button>
          )}
        </div>

        {/* Dynamic Calculator Result (si se detecta una operación matemática o conversión) */}
        {calculatedResult && (
          <div
            onClick={() => {
              navigator.clipboard.writeText(calculatedResult.result);
              onClose();
            }}
            className="p-3.5 sm:p-4 mx-3 my-2.5 bg-brand/10 border border-brand/30 rounded-2xl cursor-pointer hover:bg-brand/10 transition-colors flex items-center justify-between gap-2 min-w-0 overflow-hidden"
          >
            <div className="space-y-0.5 min-w-0 flex-1 overflow-hidden">
              <div className="flex items-center gap-2 min-w-0">
                <Zap size={15} className="text-brand shrink-0" />
                <span className="text-xs num font-semibold text-ink truncate block">
                  {calculatedResult.title}
                </span>
              </div>
              <span className="text-lg sm:text-xl num font-semibold text-brand block truncate">
                {calculatedResult.result}
              </span>
              <p className="text-xs text-muted truncate">
                {calculatedResult.subtitle} · (Haz clic o Enter para copiar)
              </p>
            </div>

            <kbd className="hidden sm:inline-block px-2.5 py-1 text-xs num font-semibold bg-card text-brand border border-brand/30 rounded-xl shrink-0">
              Enter ↵
            </kbd>
          </div>
        )}

        {/* Results List */}
        <div className="max-h-[60vh] overflow-y-auto p-2 sm:p-3 space-y-1">
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-muted text-xs">
              No hay resultados para "<span className="font-semibold text-ink">{query}</span>"
            </div>
          ) : (
            filteredItems.map((item, idx) => {
              const isSelected = idx === selectedIndex;

              return (
                <button
                  key={item.id}
                  onClick={() => {
                    item.action();
                    onClose();
                  }}
                  onMouseEnter={() => setSelectedIndex(idx)}
                  className={`w-full text-left p-3 rounded-2xl flex items-center justify-between transition-all duration-100 ${
                    isSelected
                      ? 'bg-brand/10 text-ink border border-brand/30'
                      : 'hover:bg-sunken text-ink border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`p-2 rounded-xl shrink-0 ${
                        isSelected
                          ? 'bg-brand/10 text-brand'
                          : 'bg-sunken text-muted'
                      }`}
                    >
                      {item.icon}
                    </span>

                    <div className="min-w-0">
                      <span
                        className={`font-semibold text-xs sm:text-sm block truncate ${
                          isSelected ? 'text-ink' : 'text-ink'
                        }`}
                      >
                        {item.title}
                      </span>
                      <span
                        className={`text-[11px] num block ${
                          isSelected ? 'text-muted' : 'text-muted'
                        }`}
                      >
                        {item.category}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {item.badge && (
                      <span
                        className={`text-[11px] num font-semibold px-2 py-0.5 rounded-lg ${
                          isSelected
                            ? 'bg-brand text-on-brand'
                            : 'bg-sunken text-muted border border-line'
                        }`}
                      >
                        {item.badge}
                      </span>
                    )}
                    <ArrowRight
                      size={14}
                      className={isSelected ? 'text-brand translate-x-0.5 transition-transform' : 'text-muted'}
                    />
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Footer Navigation Bar */}
        <div className="p-3 bg-sunken border-t border-line flex items-center justify-between text-xs num text-muted">
          <div className="flex items-center gap-3">
            <span><kbd className="px-1.5 py-0.5 bg-card rounded border border-line">↑↓</kbd> Navegar</span>
            <span><kbd className="px-1.5 py-0.5 bg-card rounded border border-line">↵</kbd> Seleccionar</span>
            <span><kbd className="px-1.5 py-0.5 bg-card rounded border border-line">Esc</kbd> Cerrar</span>
          </div>

          <span className="text-brand font-semibold hidden sm:inline">
            
          </span>
        </div>
      </div>
    </div>
  );
};
