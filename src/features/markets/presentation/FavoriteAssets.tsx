import React, { useState } from 'react';
import { TrendIndicator } from '@core/ui/components/TrendIndicator';
import { useFavorites } from '@core/favorites/favorites';
import { AssetAnalysisModal } from './AssetAnalysisModal';
import { formatValue, NO_DATA } from './marketFormat';
import { useMarkets } from './useMarkets';

const List: React.FC<{ ids: readonly string[] }> = ({ ids }) => {
  const { data, hasFailed } = useMarkets();
  const [openTicker, setOpenTicker] = useState<string | null>(null);

  return (
    <section aria-labelledby="favorites-title">
      <h2 id="favorites-title" className="mb-3">
        Tus favoritos
      </h2>
      {!data ? (
        <p role="status" className="app-card-surface p-5 text-sm text-muted">
          {hasFailed ? 'No pudimos traer los precios. Volvemos a intentar en un minuto.' : 'Buscando los precios…'}
        </p>
      ) : (
        <ul className="app-card-surface grid grid-cols-[repeat(auto-fit,minmax(min(100%,16rem),1fr))] gap-px overflow-hidden">
          {ids.map((id) => {
            const asset = data.assets.find((a) => a.ticker === id);
            return (
              <li key={id} className="shadow-[0_0_0_1px_rgb(var(--line))]">
                <button
                  type="button"
                  disabled={!asset}
                  onClick={() => setOpenTicker(id)}
                  className="flex h-full w-full items-center justify-between gap-3 px-4 py-3 sm:px-5 text-left hover:bg-sunken"
                >
                  <span className="min-w-0">
                    <span className="block font-semibold">{id}</span>
                    <span className="block truncate text-xs text-muted">{asset?.name ?? 'Ya no está en la lista'}</span>
                  </span>
                  {asset && (
                    <span className="num shrink-0 text-right">
                      <span className="block font-semibold">{formatValue(asset, asset.price)}</span>
                      <span className="block text-xs text-faint">
                        {asset.variation24h === null ? NO_DATA : <TrendIndicator value={asset.variation24h} size="sm" />}
                      </span>
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      )}
      <AssetAnalysisModal ticker={openTicker} onClose={() => setOpenTicker(null)} />
    </section>
  );
};

/** Los activos elegidos, en la pantalla principal. Sin favoritos no ocupa lugar ni pide precios. */
export const FavoriteAssets: React.FC = () => {
  const { ids } = useFavorites('assets');
  return ids.length > 0 ? <List ids={ids} /> : null;
};
