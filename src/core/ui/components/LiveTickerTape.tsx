import React, { useEffect, useState } from 'react';
import { DashboardMetricsDto } from '@features/dashboard/application/DashboardRepositoryPort';
import { DolarApiQuoteRepository } from '@features/dashboard/infrastructure/DolarApiQuoteRepository';
import { LOWER_IS_BETTER } from '@features/dashboard/presentation/MacroPanel';
import { TrendIndicator } from './TrendIndicator';

interface TickerItem {
  readonly id: string;
  readonly name: string;
  readonly price: string;
  readonly change?: number;
}

const toItems = (data: DashboardMetricsDto): TickerItem[] => [
  ...data.quotes.map((q) => ({
    id: q.type,
    name: q.name.split('(')[0].trim(),
    price: q.sellPrice.format(),
    change: q.variation24h?.value,
  })),
  ...data.kpis.map((k) => ({
    id: k.id,
    name: k.title.split('(')[0].trim(),
    price: k.value,
    change: k.variation?.value,
  })),
];

/** Cinta con los mismos datos que el tablero. Se detiene al pasar el cursor. */
export const LiveTickerTape: React.FC<{ refreshVersion: number }> = ({ refreshVersion }) => {
  const [items, setItems] = useState<TickerItem[]>([]);

  useEffect(() => {
    let alive = true;
    const load = () =>
      new DolarApiQuoteRepository()
        .getDashboardMetrics()
        .then((d) => alive && setItems(toItems(d)))
        .catch(() => undefined);
    load();
    const id = setInterval(load, 60_000);
    return () => {
      alive = false;
      clearInterval(id);
    };
  }, [refreshVersion]);

  return (
    <div className="h-9 border-b border-line bg-card overflow-hidden" aria-label="Cotizaciones" role="region">
      {items.length > 0 && (
        <div className="flex h-full animate-ticker">
          {[0, 1].map((copy) => (
            <ul key={copy} aria-hidden={copy === 1} className="flex items-center shrink-0">
              {items.map((item) => (
                <li key={item.id} className="flex items-center gap-2 px-5 text-xs whitespace-nowrap border-r border-line">
                  <span className="text-muted">{item.name}</span>
                  <span className="num font-semibold text-ink">{item.price}</span>
                  {item.change !== undefined && <TrendIndicator value={item.change} size="sm" lowerIsBetter={LOWER_IS_BETTER.has(item.id)} />}
                </li>
              ))}
            </ul>
          ))}
        </div>
      )}
    </div>
  );
};
