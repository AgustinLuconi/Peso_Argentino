import React, { useEffect, useState } from 'react';
import { decimal } from '@core/utils/format';
import { X, Sparkles, TrendingUp, TrendingDown, Activity, ShieldAlert, Award, Compass } from 'lucide-react';
import { Button } from '@core/ui/components/Button';
import { Badge } from '@core/ui/components/Badge';
import { useApp } from '@app/providers/AppContext';
import { BackendMarketRepository } from '../infrastructure/BackendMarketRepository';

export interface AssetAnalysisModalProps {
  ticker: string | null;
  onClose: () => void;
}

export const AssetAnalysisModal: React.FC<AssetAnalysisModalProps> = ({ ticker, onClose }) => {
  const [data, setData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const { setIsAiModalOpen } = useApp();

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    if (ticker) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
      setLoading(true);
      const repo = new BackendMarketRepository();
      repo.getAssetAnalysis(ticker).then((res) => {
        setData(res);
        setLoading(false);
      });
    }
    return () => {
      document.body.style.overflow = 'unset';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [ticker, onClose]);

  if (!ticker) return null;

  const handleAskAi = () => {
    onClose();
    setIsAiModalOpen(true);
  };

  return (
    <div className="fixed inset-0 !mt-0 z-[60] flex items-center justify-center p-3 sm:p-4 bg-navy/60 animate-fade-in">
      <div className="bg-card border border-line rounded-2xl shadow-pop max-w-2xl w-full max-h-[90vh] flex flex-col overflow-hidden animate-scale-up">
        {/* Modal Header */}
        <div className="p-4 sm:p-6 border-b border-line flex items-start justify-between gap-4 bg-sunken">
          <div className="space-y-1">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="num text-lg sm:text-xl font-semibold text-ink">
                {ticker}
              </span>
              {data?.sector && (
                <Badge variant="neutral">
                  {data.sector}
                </Badge>
              )}
              {data?.trend === 'bullish' && (
                <Badge variant="up">
                  Tendencia alcista
                </Badge>
              )}
              {data?.trend === 'bearish' && (
                <Badge variant="down">
                  Tendencia bajista
                </Badge>
              )}
            </div>
            <h3 className="font-semibold text-sm sm:text-base text-ink">
              {data?.name || 'Cargando activo...'}
            </h3>
          </div>

          <button
            onClick={onClose}
            className="p-1.5 rounded-full text-muted hover:text-ink hover:bg-sunken transition-colors"
            aria-label="Cerrar análisis"
          >
            <X size={20} />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12 gap-3">
              <div className="w-8 h-8 border-2 border-ink border-t-transparent rounded-full animate-spin" />
              <span className="label text-xs">Calculando indicadores técnicos y fundamentales...</span>
            </div>
          ) : !data ? (
            <div className="text-center py-8 text-muted">
              No se pudo cargar el análisis para este activo.
            </div>
          ) : (
            <>
              {/* Price y Primary Stats Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="bg-sunken p-3 rounded-xl min-w-0 overflow-hidden">
                  <span className="label text-[11px] block truncate">Precio spot</span>
                  <span className="num text-sm sm:text-base lg:text-lg font-semibold text-ink block truncate">
                    {data.currency === 'USD' ? 'US$ ' : '$ '}
                    {data.price?.toLocaleString('es-AR', { minimumFractionDigits: 2 })}
                  </span>
                </div>

                <div className="bg-sunken p-3 rounded-xl min-w-0 overflow-hidden">
                  <span className="label text-[11px] block truncate">Variación 24h</span>
                  <span
                    className={`num text-sm sm:text-base lg:text-lg font-semibold flex items-center gap-1 truncate ${
                      data.variation24h >= 0 ? 'text-up' : 'text-down'
                    }`}
                  >
                    {data.variation24h >= 0 ? <TrendingUp size={16} className="shrink-0" /> : <TrendingDown size={16} className="shrink-0" />}
                    <span className="truncate">{data.variation24h > 0 ? `+${decimal(data.variation24h)}%` : `${decimal(data.variation24h)}%`}</span>
                  </span>
                </div>

                <div className="bg-sunken p-3 rounded-xl min-w-0 overflow-hidden">
                  <span className="label text-[11px] block truncate">RSI (14 ruedas)</span>
                  <span
                    className={`num text-sm sm:text-base lg:text-lg font-semibold truncate block ${
                      data.rsi14 >= 70
                        ? 'text-down'
                        : data.rsi14 <= 30
                        ? 'text-up'
                        : 'text-ink'
                    }`}
                  >
                    {data.rsi14}
                    <span className="text-[11px] font-normal ml-1 text-muted truncate">
                      {data.rsi14 >= 70 ? 'Sobrecompra' : data.rsi14 <= 30 ? 'Sobrevendido' : 'Neutro'}
                    </span>
                  </span>
                </div>

                <div className="bg-sunken p-3 rounded-xl min-w-0 overflow-hidden">
                  <span className="label text-[11px] block truncate">Beta / volatilidad</span>
                  <span className="num text-sm sm:text-base lg:text-lg font-semibold text-ink truncate block">
                    {data.beta || 1.15}
                    <span className="text-[11px] font-normal ml-1 text-muted truncate">vs Merval</span>
                  </span>
                </div>
              </div>

              {/* 52-Week Range Bar (si aplica) */}
              {data.fiftyTwoWeekHigh && data.fiftyTwoWeekLow && (
                <div className="bg-sunken p-4 rounded-xl space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="label text-xs flex items-center gap-1.5">
                      <Activity size={13} className="text-brand" />
                      Rango de 52 semanas (mínimo / máximo anual)
                    </span>
                    {data.distanceTo52wHighPercent !== undefined && (
                      <span className="num text-xs text-muted">
                        {data.distanceTo52wHighPercent >= 0
                          ? `En Máximos`
                          : `${decimal(data.distanceTo52wHighPercent)}% del Máximo`}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="num text-xs text-muted shrink-0">
                      ${data.fiftyTwoWeekLow?.toLocaleString('es-AR')}
                    </span>
                    <div className="w-full bg-line h-2 rounded-full relative overflow-hidden">
                      <div
                        className="bg-brand h-full rounded-full"
                        style={{
                          width: `${Math.min(
                            100,
                            Math.max(
                              10,
                              ((data.price - data.fiftyTwoWeekLow) /
                                (data.fiftyTwoWeekHigh - data.fiftyTwoWeekLow)) *
                                100
                            )
                          )}%`,
                        }}
                      />
                    </div>
                    <span className="num text-xs text-muted shrink-0">
                      ${data.fiftyTwoWeekHigh?.toLocaleString('es-AR')}
                    </span>
                  </div>
                </div>
              )}

              {/* Fundamental Multipliers y Valuation */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {data.peRatio && (
                  <div className="p-3 bg-card border border-line rounded-xl">
                    <span className="label text-[11px] block">Ratio precio / ganancias (P/E)</span>
                    <span className="num font-semibold text-sm text-ink">
                      {data.peRatio}x
                    </span>
                  </div>
                )}
                {data.dividendYieldPercent && (
                  <div className="p-3 bg-card border border-line rounded-xl">
                    <span className="label text-[11px] block">Rendimiento por dividendo</span>
                    <span className="num font-semibold text-sm text-up">
                      {decimal(data.dividendYieldPercent)}% anual
                    </span>
                  </div>
                )}
                {data.potentialUpsidePercent && (
                  <div className="p-3 bg-card border border-line rounded-xl">
                    <span className="label text-[11px] block">Potencial objetivo consenso</span>
                    <span className="num font-semibold text-sm text-brand">
                      +{decimal(data.potentialUpsidePercent)}%
                    </span>
                  </div>
                )}
              </div>

              {/* Investment Thesis */}
              {data.investmentThesis && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Compass size={14} className="text-brand" />
                    Tesis fundamental de inversión
                  </div>
                  <p className="text-xs sm:text-sm text-muted leading-relaxed bg-sunken p-3.5 rounded-xl">
                    {data.investmentThesis}
                  </p>
                </div>
              )}

              {/* Catalysts */}
              {data.catalysts && data.catalysts.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink">
                    <Award size={14} className="text-up" />
                    Catalizadores clave de valor
                  </div>
                  <ul className="space-y-1.5">
                    {data.catalysts.map((cat: string, idx: number) => (
                      <li
                        key={idx}
                        className="text-xs text-ink flex items-start gap-2 bg-sunken p-2 rounded-lg"
                      >
                        <span className="text-brand font-semibold">•</span>
                        <span>{cat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Risk Factors */}
              {data.riskFactors && data.riskFactors.length > 0 && (
                <div className="space-y-1.5">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-down">
                    <ShieldAlert size={14} />
                    Factores de riesgo monitoreados
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {data.riskFactors.map((risk: string, idx: number) => (
                      <span
                        key={idx}
                        className="text-xs px-2.5 py-1 bg-down/10 text-down border border-down/30 rounded-lg"
                      >
                        {risk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </>
          )}
        </div>

        {/* Modal Footer with Copilot IA Trigger */}
        <div className="p-4 border-t border-line bg-sunken flex items-center justify-between gap-3">
          <Button variant="ghost" size="sm" onClick={onClose}>
            Cerrar
          </Button>

          <Button
            variant="primary"
            size="sm"
            onClick={handleAskAi}
            icon={<Sparkles size={14} className="text-brand" />}
            className="border border-brand/30"
          >
            Preguntar al Copiloto IA sobre {ticker}
          </Button>
        </div>
      </div>
    </div>
  );
};
