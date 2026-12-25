import React, { useEffect, useState } from 'react';
import { API_CONFIG } from '@core/config/api.config';
import {
  X,
  Calendar,
  DollarSign,
  TrendingUp,
  Globe,
  LineChart,
  Clock,
  Building,
  User,
  Mail,
  Download,
  Printer,
  Send,
  CheckCircle2,
} from 'lucide-react';
import { NewsletterPreviewData } from '@features/newsletter/domain/NewsletterTypes';
import { NewsletterApiClient } from '@features/newsletter/infrastructure/NewsletterApiClient';

interface NewsletterPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubscribeClick?: () => void;
}

export const NewsletterPreviewModal: React.FC<NewsletterPreviewModalProps> = ({
  isOpen,
  onClose,
  onSubscribeClick,
}) => {
  const [preview, setPreview] = useState<NewsletterPreviewData | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [dispatchEmail, setDispatchEmail] = useState<string>('');
  const [isDispatching, setIsDispatching] = useState<boolean>(false);
  const [dispatchSuccess, setDispatchSuccess] = useState<string | null>(null);
  const [showDispatchInput, setShowDispatchInput] = useState<boolean>(false);

  useEffect(() => {
    if (isOpen) {
      setLoading(true);
      NewsletterApiClient.getSamplePreview().then((data) => {
        setPreview(data);
        setLoading(false);
      });
    }
  }, [isOpen]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-2 sm:p-4 bg-navy/60 duration-200">
      <div className="relative w-full max-w-4xl max-h-[92vh] flex flex-col bg-card border border-brand/30 rounded-2xl shadow-pop overflow-hidden">
        
        {/* Top Email Client Header Bar */}
        <div className="flex items-center justify-between px-5 py-3 border-b border-line bg-card">
          <div className="flex items-center gap-2">
            <span className="text-xs num text-muted ml-2">
              Bandeja de entrada · vista previa de correo
            </span>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-muted hover:text-ink hover:bg-sunken transition-colors"
            title="Cerrar vista previa"
          >
            <X size={18} />
          </button>
        </div>

        {/* Email Metadata Simulation Header */}
        <div className="bg-sunken px-6 py-4 border-b border-line space-y-2 text-xs text-muted">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 pb-2 border-b border-line">
            <div className="flex items-center gap-2">
              <span className="num text-muted">De:</span>
              <span className="font-semibold text-ink flex items-center gap-1.5">
                <Building size={13} className="text-brand" />
                {preview?.metadata.from || 'Peso Argentino Intelligence <newsletter@pesoargentino.com.ar>'}
              </span>
            </div>
            <div className="flex items-center gap-1.5 text-muted num text-xs">
              <Calendar size={12} className="text-muted" />
              <span>{preview?.metadata.date || 'Sábado, 29 de Agosto de 2026, 17:45 hs'}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 pb-2 border-b border-line">
            <span className="num text-muted">Para:</span>
            <span className="text-muted flex items-center gap-1.5">
              <User size={13} className="text-brand" />
              {preview?.metadata.to || 'analista@institucional.com.ar'}
            </span>
          </div>

          <div className="flex items-start gap-2 pt-0.5">
            <span className="num text-muted shrink-0 mt-0.5">Asunto:</span>
            <span className="font-semibold text-brand text-xs sm:text-sm leading-snug">
              {preview?.metadata.subject || 'Briefing Financiero #148 | Cierre de Mercados'}
            </span>
          </div>
        </div>

        {/* Email Body Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 bg-canvas text-ink">
          {loading ? (
            <div className="py-20 text-center space-y-3">
              <div className="w-8 h-8 border-2 border-brand/30 border-t-brand rounded-full animate-spin mx-auto" />
              <p className="text-xs text-muted num">Renderizando formato de correo...</p>
            </div>
          ) : preview ? (
            <div className="max-w-3xl mx-auto space-y-6">

              {/* 1. Header Banner / Brand */}
              <div className="rounded-xl bg-card p-5 border border-brand/30 text-center space-y-1.5">
                <div className="flex items-center justify-center gap-2">
                  <span className="text-xs num font-semibold text-brand px-2 py-0.5 rounded bg-brand/10 border border-brand/30">
                    Edición diaria, {preview.metadata.editionNumber}
                  </span>
                </div>
                <h1 className="text-xl sm:text-2xl font-semibold text-ink">
                  Peso Argentino
                </h1>
                <p className="text-xs num text-muted">
                  Briefing institucional de mercados y panorama macroeconómico
                </p>
              </div>

              {/* 2. Executive Summary y Takeaways */}
              <div className="p-5 rounded-xl bg-card border border-line space-y-4">
                <div className="border-b border-line pb-2.5 flex items-center justify-between">
                  <h2 className="text-sm font-semibold text-brand flex items-center gap-2">
                    <TrendingUp size={16} /> Resumen ejecutivo de la jornada
                  </h2>
                  <span className="text-xs num text-muted">17:30 hs</span>
                </div>
                <p className="text-xs sm:text-sm text-muted leading-relaxed bg-sunken p-3.5 rounded-lg border border-line">
                  {preview.executiveSummary}
                </p>

                {/* Key Bullet Highlights */}
                <div className="space-y-2 pt-1">
                  <span className="text-xs font-semibold text-ink block">Puntos clave del día:</span>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {preview.keyHighlights.map((hl, idx) => (
                      <div
                        key={idx}
                        className="p-2.5 rounded-lg bg-sunken border border-line text-xs text-muted flex items-start gap-2"
                      >
                        <span className="num text-brand font-semibold shrink-0">{idx + 1}.</span>
                        <span className="leading-snug">{hl}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* 3. Section: Monitor Cambiario y Dólar */}
              <div className="p-5 rounded-xl bg-card border border-line space-y-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                    <DollarSign size={16} className="text-brand" /> Monitor cambiario y brecha
                  </h3>
                  <span className="text-xs num text-muted">Cotizaciones al cierre</span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead>
                      <tr className="border-b border-line text-muted num text-xs">
                        <th className="py-2 px-2 font-medium">Cotización</th>
                        <th className="py-2 px-2 font-medium text-right">Compra</th>
                        <th className="py-2 px-2 font-medium text-right">Venta</th>
                        <th className="py-2 px-2 font-medium text-right">Spread</th>
                        <th className="py-2 px-2 font-medium text-right">Brecha s/May.</th>
                        <th className="py-2 px-2 font-medium text-right">Var. 24h</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-line">
                      {preview.quotes.map((q) => (
                        <tr key={q.code} className="hover:bg-sunken transition-colors">
                          <td className="py-2.5 px-2 font-semibold text-ink flex items-center gap-1.5">
                            <span>{q.name}</span>
                          </td>
                          <td className="py-2.5 px-2 text-right num text-muted">{q.buy}</td>
                          <td className="py-2.5 px-2 text-right num font-semibold text-ink">{q.sell}</td>
                          <td className="py-2.5 px-2 text-right num text-muted">{q.spread}</td>
                          <td className="py-2.5 px-2 text-right num text-brand font-semibold">{q.breach}</td>
                          <td className="py-2.5 px-2 text-right num">
                            <span
                              className={`px-1.5 py-0.5 rounded text-[11px] font-semibold ${
                                q.isPositive
                                  ? 'bg-up/10 text-up'
                                  : 'bg-down/10 text-down'
                              }`}
                            >
                              {q.variation}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* 4. Section: Macroeconomía, BCRA y Tasas */}
              <div className="p-5 rounded-xl bg-card border border-line space-y-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                    <TrendingUp size={16} className="text-warn" /> Macroeconomía, BCRA y tasas
                  </h3>
                  <span className="text-xs num text-muted">Variables oficiales</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                  {preview.macroIndicators.map((item, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-card border border-line space-y-1 hover:border-brand/30 transition-colors"
                    >
                      <span className="text-xs num text-muted block">{item.label}</span>
                      <div className="flex items-baseline justify-between">
                        <span className="text-base font-semibold text-ink num">{item.value}</span>
                        <span className="text-[11px] num text-muted">{item.source}</span>
                      </div>
                      <span className="text-xs text-brand block">{item.trend}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 5. Section: Renta Fija y Bonos Soberanos */}
              <div className="p-5 rounded-xl bg-card border border-line space-y-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                    <LineChart size={16} className="text-brand" /> Renta fija soberana y Lecaps
                  </h3>
                  <span className="text-xs num text-muted">BYMA / MAE</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  {preview.sovereignBonds.map((b) => (
                    <div
                      key={b.ticker}
                      className="p-3 rounded-lg bg-card border border-line space-y-1.5"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-brand num">{b.ticker}</span>
                        <span className="text-[11px] font-semibold text-brand num">
                          {b.variation24h}
                        </span>
                      </div>
                      <span className="text-xs text-muted block truncate">{b.name}</span>
                      <div className="pt-1 border-t border-line flex items-center justify-between text-xs num">
                        <span className="text-ink font-semibold">{b.priceUsd}</span>
                        <span className="text-muted">TIR: <strong className="text-ink">{b.tirPercent}</strong></span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* 6. Section: Mercados Internacionales y Commodities */}
              <div className="p-5 rounded-xl bg-card border border-line space-y-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                    <Globe size={16} className="text-brand" /> Mercados Globales y commodities
                  </h3>
                  <span className="text-xs num text-muted">Wall Street / chicago</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {preview.globalMarkets.map((g, idx) => (
                    <div
                      key={idx}
                      className="p-3 rounded-lg bg-card border border-line space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-ink">{g.asset}</span>
                        <div className="flex items-center gap-1.5 num text-xs">
                          <span className="text-ink font-semibold">{g.value}</span>
                          <span className="text-brand text-[11px] font-semibold">
                            {g.variation}
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-muted leading-snug">{g.takeaway}</p>
                    </div>
                  ))}
                </div>
              </div>

              {/* 7. Section: Agenda Financiera */}
              <div className="p-5 rounded-xl bg-card border border-line space-y-3">
                <div className="flex items-center justify-between border-b border-line pb-2">
                  <h3 className="text-sm font-semibold text-ink flex items-center gap-2">
                    <Clock size={16} className="text-warn" /> Agenda financiera y próximos eventos
                  </h3>
                  <span className="text-xs num text-muted">Calendario oficial</span>
                </div>

                <div className="space-y-2">
                  {preview.upcomingAgenda.map((ag, idx) => (
                    <div
                      key={idx}
                      className="p-2.5 rounded-lg bg-card border border-line flex items-start justify-between gap-3 text-xs"
                    >
                      <div className="space-y-0.5">
                        <span className="num text-brand text-xs font-semibold block">
                          {ag.dateOrTime}
                        </span>
                        <span className="text-muted">{ag.event}</span>
                      </div>
                      <span
                        className={`text-[11px] num font-semibold px-2 py-0.5 rounded shrink-0 ${
                          ag.impactLevel === 'high'
                            ? 'bg-down/10 text-down border border-down/30'
                            : 'bg-warn/10 text-warn border border-warn/30'
                        }`}
                      >
                        {ag.impactLevel === 'high' ? 'Impacto Alto' : 'Impacto Medio'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {/* 8. Institutional Email Footer */}
              <div className="p-5 rounded-xl bg-sunken text-center space-y-2 text-xs text-muted">
                <p className="text-xs leading-relaxed">
                  Este informe es elaborado por el equipo de research e intelligence de <strong>Peso Argentino</strong> con fuentes oficiales de BNA, BCRA, INDEC, BYMA y Reserva Federal.
                </p>
                <div className="pt-2 border-t border-line flex flex-wrap items-center justify-center gap-3 text-xs text-muted">
                  <span className="hover:text-brand cursor-pointer transition-colors">Administrar preferencias</span>
                  <span>·</span>
                  <span className="hover:text-brand cursor-pointer transition-colors">Ver en versión web</span>
                  <span>·</span>
                  <span className="hover:text-down cursor-pointer transition-colors">Desuscribirme</span>
                </div>
              </div>
            </div>
          ) : (
            <p className="text-center text-xs text-muted py-12">No se pudo cargar el ejemplar.</p>
          )}
        </div>

        {/* Modal Bottom Action Bar */}
        <div className="px-6 py-3.5 border-t border-line bg-card flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full sm:w-auto">
            {showDispatchInput ? (
              <div className="flex items-center gap-2 w-full sm:w-auto">
                <input
                  type="email"
                  placeholder="ejemplo@correo.com"
                  value={dispatchEmail}
                  onChange={(e) => setDispatchEmail(e.target.value)}
                  className="px-3 py-1.5 rounded-lg bg-card border border-line text-xs text-ink placeholder-muted focus:outline-none focus:border-brand"
                />
                <button
                  disabled={isDispatching || !dispatchEmail}
                  onClick={async () => {
                    setIsDispatching(true);
                    setDispatchSuccess(null);
                    const res = await NewsletterApiClient.dispatchEmail(dispatchEmail);
                    setIsDispatching(false);
                    setDispatchSuccess(res.message);
                    setTimeout(() => setDispatchSuccess(null), 5000);
                  }}
                  className="px-3 py-1.5 bg-brand text-on-brand text-xs font-semibold rounded-lg hover:bg-brand/90 transition-all flex items-center gap-1 disabled:opacity-50"
                >
                  <Send size={13} />
                  {isDispatching ? 'Enviando...' : 'Enviar'}
                </button>
                <button
                  onClick={() => setShowDispatchInput(false)}
                  className="text-xs text-muted hover:text-ink px-2"
                >
                  Cancelar
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setShowDispatchInput(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-line text-xs text-muted hover:text-brand hover:border-brand/30 transition-colors"
                >
                  <Mail size={13} />
                  Enviar a mi correo
                </button>

                <button
                  onClick={() => {
                    window.location.href = API_CONFIG.getEndpoint('/api/v1/newsletter/download-html');
                  }}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-line text-xs text-muted hover:text-ink hover:border-line transition-colors"
                >
                  <Download size={13} />
                  Descargar HTML
                </button>

                <button
                  onClick={() => window.print()}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-card border border-line text-xs text-muted hover:text-ink hover:border-line transition-colors"
                >
                  <Printer size={13} />
                  Imprimir
                </button>
              </div>
            )}

            {dispatchSuccess && (
              <span className="text-xs text-brand flex items-center gap-1 pl-2 font-medium">
                <CheckCircle2 size={12} /> {dispatchSuccess}
              </span>
            )}
          </div>

          <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
            <button
              onClick={onClose}
              className="px-4 py-2 text-xs text-muted hover:text-ink transition-colors"
            >
              Cerrar
            </button>
            {onSubscribeClick && (
              <button
                onClick={() => {
                  onClose();
                  onSubscribeClick();
                }}
                className="px-5 py-2 text-xs font-semibold bg-brand hover:bg-brand/90 text-on-brand rounded-xl transition-all transform"
              >
                Suscribirme a este informe
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
