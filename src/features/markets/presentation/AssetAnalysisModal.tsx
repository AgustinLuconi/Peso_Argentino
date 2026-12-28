import React, { useEffect, useState } from 'react';
import { Sparkles } from 'lucide-react';
import { useApp } from '@app/providers/AppContext';
import { Button } from '@core/ui/components/Button';
import { FavoriteButton } from '@core/favorites/FavoriteButton';
import { Modal } from '@core/ui/components/Modal';
import { TrendIndicator } from '@core/ui/components/TrendIndicator';
import { decimal, fixed } from '@core/utils/format';
import { AssetAnalysis } from '../application/MarketRepositoryPort';
import { BackendMarketRepository } from '../infrastructure/BackendMarketRepository';
import { AssetPriceChart } from './AssetPriceChart';
import { formatSource, formatValue, NO_DATA } from './marketFormat';

const repository = new BackendMarketRepository();

type State =
  | { readonly kind: 'loading' }
  | { readonly kind: 'error' }
  | { readonly kind: 'ready'; readonly asset: AssetAnalysis };

const change = (value: number | null) =>
  value === null ? <span className="text-sm font-medium text-faint">{NO_DATA}</span> : <TrendIndicator value={value} className="!text-base" />;

const rsiNote = (rsi: number) => (rsi >= 70 ? 'sobrecompra' : rsi <= 30 ? 'sobreventa' : 'neutral');

export const AssetAnalysisModal: React.FC<{ ticker: string | null; onClose: () => void }> = ({ ticker, onClose }) => {
  const { setIsAiModalOpen } = useApp();
  const [state, setState] = useState<State>({ kind: 'loading' });

  useEffect(() => {
    if (!ticker) return;
    let alive = true;
    setState({ kind: 'loading' });
    repository
      .getAssetAnalysis(ticker)
      .then((asset) => alive && setState({ kind: 'ready', asset }))
      .catch(() => alive && setState({ kind: 'error' }));
    return () => {
      alive = false;
    };
  }, [ticker]);

  const asset = state.kind === 'ready' ? state.asset : null;
  const facts: readonly (readonly [string, React.ReactNode])[] = asset
    ? [
        ['Día', change(asset.variation24h)],
        ['30 días', change(asset.variationMonth)],
        ['1 año', change(asset.variationYear)],
        ['RSI de 14 ruedas', asset.rsi14 === null ? NO_DATA : `${decimal(asset.rsi14)}, ${rsiNote(asset.rsi14)}`],
        ['Mínimo de 1 año', formatValue(asset, asset.low52w)],
        ['Máximo de 1 año', formatValue(asset, asset.high52w)],
        ...(asset.tirPercent !== undefined ? [['TIR anual', `${fixed(asset.tirPercent, 2)}%`] as const] : []),
        ...(asset.parityPercent !== undefined ? [['Paridad', `${fixed(asset.parityPercent, 1)}%`] as const] : []),
        ...(asset.tem !== undefined ? [['Tasa efectiva mensual', `${fixed(asset.tem, 2)}%`] as const] : []),
        ...(asset.maturityDate ? [['Vencimiento', asset.maturityDate] as const] : []),
      ]
    : [];

  return (
    <Modal isOpen={ticker !== null} onClose={onClose} title={ticker ?? ''} subtitle={asset?.name} maxWidth="2xl">
      {state.kind === 'loading' && <p className="py-10 text-center text-sm text-muted">Buscando precio e historial</p>}
      {state.kind === 'error' && (
        <p role="alert" className="py-10 text-center text-sm text-muted">
          No pudimos traer los datos de este activo. Cerrá la ficha y volvé a abrirla en un minuto.
        </p>
      )}
      {asset && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="num text-3xl font-semibold">{formatValue(asset, asset.price)}</p>
              <p className="num mt-1 text-[13px] text-muted">{formatSource(asset)}</p>
            </div>
            <FavoriteButton kind="assets" id={asset.ticker} name={asset.ticker} showLabel />
          </div>

          <AssetPriceChart key={asset.ticker} asset={asset} />

          <dl className="grid grid-cols-2 sm:grid-cols-3 gap-px bg-line border border-line rounded-xl overflow-hidden">
            {facts.map(([label, value]) => (
              <div key={label} className="bg-card p-3">
                <dt className="label">{label}</dt>
                <dd className="num mt-0.5 text-base font-semibold">{value}</dd>
              </div>
            ))}
          </dl>

          {asset.context && (
            <section className="rounded-xl bg-sunken p-4 text-sm">
              <h4 className="font-semibold">Contexto del sector: {asset.context.sector.toLowerCase()}</h4>
              <p className="mt-0.5 text-xs text-faint">Texto orientativo. No se actualiza con el mercado.</p>
              <p className="mt-3 leading-relaxed text-muted">{asset.context.summary}</p>
              <h5 className="mt-4 font-medium">Qué lo mueve</h5>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
                {asset.context.drivers.map((d) => (
                  <li key={d}>{d}</li>
                ))}
              </ul>
              <h5 className="mt-4 font-medium">Riesgos</h5>
              <ul className="mt-1 list-disc space-y-1 pl-5 text-muted">
                {asset.context.risks.map((r) => (
                  <li key={r}>{r}</li>
                ))}
              </ul>
            </section>
          )}

          <Button
            variant="outline"
            size="sm"
            icon={<Sparkles size={15} />}
            onClick={() => {
              onClose();
              setIsAiModalOpen(true);
            }}
          >
            Preguntar al copiloto
          </Button>
        </div>
      )}
    </Modal>
  );
};
