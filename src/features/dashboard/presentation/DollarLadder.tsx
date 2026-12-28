import React, { useEffect, useState } from 'react';
import { ChevronDown, Pin, PinOff } from 'lucide-react';
import { clsx } from 'clsx';
import { useFavorites } from '@core/favorites/favorites';
import { AnimatedNumber } from '@core/ui/components/AnimatedNumber';
import { Button } from '@core/ui/components/Button';
import { TrendIndicator } from '@core/ui/components/TrendIndicator';
import { DollarType, MarketQuote } from '../domain/MarketQuote';
import { DOLLAR_DETAILS } from './dollarDetails';

const price = (n: number) =>
  `$ ${n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const COLUMNS =
  'lg:grid-cols-[minmax(8.5rem,1fr)_6.5rem_minmax(0,3.2fr)_7rem_5rem_5rem_1.25rem]';

/**
 * Todos los dólares sobre un mismo eje de precio. La línea dorada es el oficial;
 * el largo de cada barra es la brecha. Al cargar, las barras se abren desde el oficial.
 */
export const DollarLadder: React.FC<{ quotes: MarketQuote[] }> = ({ quotes }) => {
  const [openType, setOpenType] = useState<DollarType | null>(null);
  const [isOpened, setIsOpened] = useState(false);
  const { isFavorite: isPinned, toggle: togglePin } = useFavorites('dollars');

  useEffect(() => {
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setIsOpened(true)));
    return () => cancelAnimationFrame(id);
  }, []);

  const rows = [...quotes].sort((a, b) => a.sellPrice.amount - b.sellPrice.amount);
  const official = (quotes.find((q) => q.type === 'oficial') ?? rows[0])?.sellPrice.amount;
  if (!official) return null;

  const lo = rows[0].sellPrice.amount;
  const hi = rows[rows.length - 1].sellPrice.amount;
  const pad = (hi - lo || 1) * 0.04;
  const at = (v: number) => ((v - lo + pad) / (hi - lo + pad * 2)) * 100;
  const zero = at(official);
  // Los fijados van primero; dentro de cada grupo sigue el orden por precio
  const ordered = [...rows.filter((q) => isPinned(q.type)), ...rows.filter((q) => !isPinned(q.type))];

  return (
    <div className="app-card-surface overflow-hidden">
      <div className={clsx('hidden lg:grid gap-4 px-6 pt-4 pb-2 text-xs font-medium text-faint', COLUMNS)} aria-hidden>
        <span>Dólar</span>
        <span className="text-right">Compra</span>
        <span className="relative">
          <span className="absolute -translate-x-1/2 whitespace-nowrap text-muted" style={{ left: `${zero}%` }}>
            Oficial
          </span>
        </span>
        <span className="text-right">Venta</span>
        <span className="text-right">vs. oficial</span>
        <span className="text-right">Día</span>
        <span />
      </div>

      <ul>
        {ordered.map((quote, i) => {
          const details = DOLLAR_DETAILS[quote.type];
          const sell = quote.sellPrice.amount;
          const gap = (sell / official - 1) * 100;
          const isOfficial = quote.type === 'oficial';
          const isOpen = openType === quote.type;
          const pos = at(sell);
          const delay = `${120 + i * 60}ms`;

          return (
            <li key={quote.type} className="border-t border-line first:border-t-0 lg:first:border-t">
              <button
                type="button"
                aria-expanded={isOpen}
                onClick={() => setOpenType(isOpen ? null : quote.type)}
                className={clsx(
                  'w-full text-left px-4 sm:px-6 py-3 lg:py-0 lg:h-14 grid gap-x-4 gap-y-2.5 items-center grid-cols-[1fr_auto_1.25rem] active:!scale-100',
                  COLUMNS,
                  isOpen ? 'bg-sunken' : 'hover:bg-sunken'
                )}
              >
                <span className="font-semibold text-[15px]">
                  {details.shortName}
                  {isPinned(quote.type) && <Pin size={13} className="ml-1.5 inline -mt-0.5 fill-sol text-sol" aria-label="fijado arriba" />}
                  <span className="num block lg:hidden mt-0.5 text-xs font-normal text-muted">
                    Compra {price(quote.buyPrice.amount)}
                  </span>
                </span>

                <span className="num hidden lg:block text-right text-muted">
                  <AnimatedNumber value={quote.buyPrice.amount} format={price} />
                </span>

                <span className="relative h-6 lg:h-14 order-last lg:order-none col-span-full lg:col-span-1" aria-hidden>
                  <span className="absolute inset-y-0 w-0.5 -translate-x-1/2 bg-sol" style={{ left: `${zero}%` }} />
                  {!isOfficial && (
                    <span
                      className="absolute top-1/2 h-1.5 -mt-[3px] rounded-full bg-brand/30 transition-[width,left] duration-700 ease-out"
                      style={{
                        left: `${isOpened ? Math.min(zero, pos) : zero}%`,
                        width: `${isOpened ? Math.abs(pos - zero) : 0}%`,
                        transitionDelay: delay,
                      }}
                    />
                  )}
                  <span
                    className={clsx(
                      'absolute top-1/2 h-3.5 w-3.5 -mt-[7px] -ml-[7px] rounded-full border-2 border-card transition-[left] duration-700 ease-out',
                      isOfficial ? 'bg-sol' : 'bg-brand'
                    )}
                    style={{ left: `${isOpened ? pos : zero}%`, transitionDelay: delay }}
                  />
                </span>

                <span className="text-right">
                  <span className="text-[17px] lg:text-base font-semibold">
                    <AnimatedNumber value={sell} format={price} />
                  </span>
                  <span className="num lg:hidden mt-0.5 flex justify-end gap-2 text-xs text-muted">
                    {!isOfficial && `${gap > 0 ? '+' : '−'}${Math.abs(gap).toFixed(1).replace('.', ',')}% vs. oficial`}
                    {quote.variation24h && <TrendIndicator value={quote.variation24h.value} size="sm" />}
                  </span>
                </span>

                <span className="num hidden lg:block text-right text-[13px] text-muted">
                  {isOfficial ? '' : `${gap > 0 ? '+' : '−'}${Math.abs(gap).toFixed(1).replace('.', ',')}%`}
                </span>
                <span className="hidden lg:block text-right">
                  {quote.variation24h ? (
                    <TrendIndicator value={quote.variation24h.value} />
                  ) : (
                    <span className="text-xs text-faint">Sin datos</span>
                  )}
                </span>
                <ChevronDown
                  size={16}
                  className={clsx('text-faint transition-transform duration-300', isOpen && 'rotate-180')}
                />
              </button>

              <div className={clsx('accordion-content-wrapper bg-sunken', isOpen && 'is-open')}>
                <div className="accordion-content-inner">
                  <dl className="px-4 sm:px-6 pb-5 pt-1 grid gap-x-8 gap-y-4 sm:grid-cols-2 xl:grid-cols-5 text-[13px]">
                    {(
                      [
                        ['Dónde opera', details.market],
                        ['Impuestos', details.taxes],
                        ['Liquidación', details.settlement],
                        ['Límite', details.limit],
                        ['Diferencia compra y venta', `${quote.spread.format()} (${quote.spreadPercent.format({ showSign: false })})`],
                      ] as const
                    ).map(([term, text]) => (
                      <div key={term}>
                        <dt className="label">{term}</dt>
                        <dd className="mt-0.5 leading-snug">{text}</dd>
                      </div>
                    ))}
                  </dl>
                  <div className="px-4 sm:px-6 pb-5">
                    <Button
                      size="sm"
                      variant="outline"
                      tabIndex={isOpen ? 0 : -1}
                      icon={isPinned(quote.type) ? <PinOff size={15} /> : <Pin size={15} />}
                      onClick={() => togglePin(quote.type)}
                    >
                      {isPinned(quote.type) ? 'Dejar de fijar' : 'Fijar arriba'}
                    </Button>
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};
