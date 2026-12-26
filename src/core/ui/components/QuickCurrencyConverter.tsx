import React, { useEffect, useState } from 'react';
import { ArrowDownUp } from 'lucide-react';
import { clsx } from 'clsx';
import { DolarApiQuoteRepository } from '@features/dashboard/infrastructure/DolarApiQuoteRepository';
import { MarketQuote } from '@features/dashboard/domain/MarketQuote';
import { Modal } from './Modal';
import { AnimatedNumber } from './AnimatedNumber';

export interface QuickCurrencyConverterProps {
  isOpen: boolean;
  onClose: () => void;
}

const PRESETS = {
  ARS: [50_000, 100_000, 500_000, 1_000_000],
  USD: [50, 100, 500, 1_000],
} as const;

const SYMBOL = { ARS: '$', USD: 'US$' } as const;
const format = (n: number) => n.toLocaleString('es-AR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const QuickCurrencyConverter: React.FC<QuickCurrencyConverterProps> = ({ isOpen, onClose }) => {
  const [quotes, setQuotes] = useState<MarketQuote[]>([]);
  const [from, setFrom] = useState<'ARS' | 'USD'>('ARS');
  const [selectedType, setSelectedType] = useState<string>('mep');
  const [amount, setAmount] = useState<number>(100_000);

  useEffect(() => {
    if (!isOpen) return;
    let alive = true;
    new DolarApiQuoteRepository().getDashboardMetrics().then((d) => alive && setQuotes(d.quotes)).catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [isOpen]);

  const quote = quotes.find((q) => q.type === selectedType) ?? quotes[0];
  const to = from === 'ARS' ? 'USD' : 'ARS';
  // Con pesos se compra al precio de venta; al vender dólares se recibe el de compra
  const rate = quote ? (from === 'ARS' ? quote.sellPrice.amount : quote.buyPrice.amount) : 0;
  const result = rate > 0 ? (from === 'ARS' ? amount / rate : amount * rate) : 0;

  const invert = () => {
    setFrom(to);
    setAmount(to === 'USD' ? 100 : 100_000);
  };

  return (
    <Modal isOpen={isOpen} onClose={onClose} title="Conversor" subtitle="Con la última cotización disponible" maxWidth="lg">
      <div className="space-y-5">
        <div>
          <label htmlFor="converter-amount" className="label">
            {from === 'ARS' ? 'Tengo pesos' : 'Tengo dólares'}
          </label>
          <div className="mt-1.5 flex items-baseline gap-2 border-b-2 border-line focus-within:border-brand pb-2">
            <span className="text-xl text-faint">{SYMBOL[from]}</span>
            <input
              id="converter-amount"
              type="number"
              inputMode="decimal"
              min="0"
              value={amount || ''}
              onChange={(e) => setAmount(Math.max(0, parseFloat(e.target.value) || 0))}
              className="num w-full bg-transparent text-3xl font-semibold outline-none"
            />
            <button
              type="button"
              onClick={invert}
              aria-label={`Convertir de ${to} a ${from}`}
              className="p-2 rounded-lg text-brand hover:bg-brand/10 shrink-0"
            >
              <ArrowDownUp
                size={20}
                className={clsx('transition-transform duration-300 ease-out', from === 'USD' && 'rotate-180')}
              />
            </button>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            {PRESETS[from].map((p) => (
              <button
                key={p}
                type="button"
                onClick={() => setAmount(p)}
                className={clsx(
                  'app-pill-btn num',
                  amount === p ? 'border-brand/30 bg-brand/10 text-brand' : 'border-line text-muted hover:text-ink'
                )}
              >
                {SYMBOL[from]} {p.toLocaleString('es-AR')}
              </button>
            ))}
          </div>
        </div>

        <div className="rounded-xl bg-sunken p-4">
          <p className="label">{to === 'USD' ? 'Comprás' : 'Recibís'}</p>
          <p className="mt-1 text-3xl font-semibold">
            {SYMBOL[to]} <AnimatedNumber key={to} value={result} format={format} />
          </p>
          {quote && (
            <p className="num mt-1 text-[13px] text-muted">
              A {quote[from === 'ARS' ? 'sellPrice' : 'buyPrice'].format()} por dólar ({from === 'ARS' ? 'venta' : 'compra'})
            </p>
          )}
        </div>

        <fieldset>
          <legend className="label mb-2">Tipo de dólar</legend>
          <div className="divide-y divide-line border-y border-line">
            {quotes.map((q) => {
              const active = q.type === quote?.type;
              return (
                <button
                  key={q.type}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setSelectedType(q.type)}
                  className={clsx(
                    'w-full flex items-center justify-between gap-3 py-2.5 px-2 text-sm text-left',
                    active ? 'text-brand font-medium' : 'hover:bg-sunken'
                  )}
                >
                  {q.name.split('(')[0].trim()}
                  <span className="num">{(from === 'ARS' ? q.sellPrice : q.buyPrice).format()}</span>
                </button>
              );
            })}
          </div>
        </fieldset>
      </div>
    </Modal>
  );
};
