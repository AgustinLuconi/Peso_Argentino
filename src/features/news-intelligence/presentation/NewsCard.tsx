import React, { useState } from 'react';
import { fixed } from '@core/utils/format';
import { IntelligenceNews } from '../domain/IntelligenceNews';
import { Card } from '@core/ui/components/Card';
import { Badge } from '@core/ui/components/Badge';
import { Clock, TrendingUp, TrendingDown, Sparkles, ChevronDown, BookOpen, Cpu, RefreshCw, CheckCircle2 } from 'lucide-react';
import { LlmApiClient, LlmClassificationDto } from '../infrastructure/LlmApiClient';

export const NewsCard: React.FC<{
  news: IntelligenceNews;
  onSelect?: () => void;
}> = ({ news }) => {
  const [isExpanded, setIsExpanded] = useState(false);
  const [isClassifying, setIsClassifying] = useState(false);
  const [aiClassification, setAiClassification] = useState<LlmClassificationDto | null>(null);

  const impactConfig = {
    critico: { label: 'Impacto crítico', variant: 'down' as const },
    alto: { label: 'Impacto alto', variant: 'brand' as const },
    moderado: { label: 'Moderado', variant: 'neutral' as const },
  };

  const currentImpact = impactConfig[news.impactLevel];

  const handleClassifyWithAi = async () => {
    if (isClassifying) return;
    setIsClassifying(true);
    try {
      const result = await LlmApiClient.classifyNews(news.title, news.summary, news.source);
      if (result) {
        setAiClassification(result);
        setIsExpanded(true);
      }
    } finally {
      setIsClassifying(false);
    }
  };

  const getExtendedEditorialAnalysis = (id: string) => {
    switch (id) {
      case 'news-1':
        return {
          leadAnalysis: 'La eliminación de los pasivos remunerados y la absorción de liquidez a través de LEFIs ha neutralizado la emisión endógena del Banco Central, estabilizando la base monetaria amplia en términos reales.',
          transmissionChannel: 'Canal de transmisión: Tasa de interés de política monetaria en 32% TNA impacta directamente en las tasas pasivas de plazos fijos y en el costo de fondeo interbancario.',
          marketConsensus: 'Consenso de mercado: Las mesas de dinero proyectan continuidad en la compresión del spread soberano y estabilidad cambiaria mientras el ancla fiscal sostenga el superávit financiero.',
        };
      case 'news-2':
        return {
          leadAnalysis: 'El flujo de ingreso de divisas por exportaciones del complejo sojero y energético, combinado con las compras diarias del BCRA en el MULC, fortalece las reservas netas.',
          transmissionChannel: 'Canal de transmisión: Incremento de reservas brutas hacia la meta acordada con organismos multilaterales reduce la prima de riesgo de los bonos Globales (GD30/AL30).',
          marketConsensus: 'Consenso de mercado: Probabilidad de reingreso al mercado voluntario de crédito en 2025/2026 supeditado al levantamiento gradual de restricciones cambiarias.',
        };
      default:
        return {
          leadAnalysis: 'El monitoreo de variables de alta frecuencia confirma la correlación entre la disciplina fiscal y la reducción de las expectativas inflacionarias del Relevamiento de Expectativas de Mercado (REM).',
          transmissionChannel: 'Canal de transmisión: Ancla cambiaria mediante crawling peg al 2% mensual combinada con superávit primario.',
          marketConsensus: 'Consenso de mercado: Rebalanceo favorable de carteras hacia instrumentos en pesos a tasa fija (Lecaps) y títulos soberanos en moneda dura.',
        };
    }
  };

  const extended = getExtendedEditorialAnalysis(news.id);

  const activeSentiment = aiClassification ? aiClassification.sentiment : news.marketSentiment;

  return (
    <Card
      className={`space-y-3.5 transition-all duration-300 ${
        isExpanded ? 'border-brand' : 'hover:border-brand/30'
      }`}
    >
      {/* Top Metadata */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line pb-2.5">
        <div className="flex items-center gap-1.5 flex-wrap">
          <Badge variant={currentImpact.variant}>
            {currentImpact.label}
          </Badge>
          {news.region && (
            <Badge>{news.region.replace(/[\u{1F1E6}-\u{1FAFF}]/gu, '').trim()}</Badge>
          )}
          <span className="label text-faint font-semibold">
            {news.source}
          </span>
          
        </div>

        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1.5 text-xs text-muted">
            <Clock size={12} className="text-faint" />
            <span>{news.publishedAt}</span>
          </div>

          <button
            onClick={handleClassifyWithAi}
            disabled={isClassifying}
            className="px-2.5 py-1 text-[11px] font-semibold text-ink bg-sunken hover:bg-brand/10 hover:text-brand border border-line hover:border-brand/30 rounded-lg flex items-center gap-1.5 transition-all"
            title="Clasificar con motor de inteligencia artificial gratuito"
          >
            {isClassifying ? (
              <>
                <RefreshCw size={11} className="animate-spin text-brand" />
                <span>Analizando...</span>
              </>
            ) : (
              <>
                <Cpu size={11} className="text-brand" />
                <span>Clasificar IA</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Title y Summary */}
      <div>
        <h3 className="font-semibold text-base sm:text-lg text-ink group-hover:text-brand transition-colors leading-snug">
          {news.title}
        </h3>
        <p className="text-muted text-xs mt-1.5 leading-relaxed">
          {news.summary}
        </p>
      </div>

      {/* AI Key Takeaways Bullet Points */}
      <div className="p-3.5 bg-sunken rounded-2xl space-y-1.5">
        <div className="flex items-center gap-1.5 label text-ink">
          <Sparkles size={13} className="text-brand" />
          <span>Puntos clave macroeconómicos:</span>
        </div>
        <ul className="text-xs text-ink space-y-1 pl-3.5 list-disc marker:text-brand">
          {news.keyTakeaways.map((point, idx) => (
            <li key={idx} className="leading-snug">
              {point}
            </li>
          ))}
        </ul>
      </div>

      {/* Expand / Collapse Button for Editorial Deep Dive */}
      <button
        onClick={() => setIsExpanded((prev) => !prev)}
        className="w-full px-3 py-2 bg-sunken hover:bg-sunken border border-line rounded-xl text-xs font-semibold text-ink flex items-center justify-between transition-colors select-none"
      >
        <div className="flex items-center gap-2">
          <BookOpen size={14} className="text-brand" />
          <span>{isExpanded ? 'Ocultar Análisis Extendido' : 'Leer Análisis y Contexto Regulatorio'}</span>
        </div>
        <ChevronDown
          size={14}
          className={`text-brand transition-transform duration-300 ease-[cubic-bezier(0.16,1,0.3,1)] ${
            isExpanded ? 'rotate-180' : ''
          }`}
        />
      </button>

      {/* Fluid Expandable Editorial Deep-Dive Drawer */}
      <div
        className={`accordion-content-wrapper ${
          isExpanded ? 'is-open' : ''
        }`}
      >
        <div className="accordion-content-inner">
          <div className="p-4 bg-brand/10 rounded-2xl border border-brand/30 text-xs space-y-2.5 my-1">
            {aiClassification ? (
              <div className="space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-brand/30">
                  <span className="label text-brand font-semibold flex items-center gap-1.5">
                    <CheckCircle2 size={14} className="text-up" />
                    Clasificación IA: {aiClassification.provider}
                  </span>
                  <span className="num text-[11px] text-faint">
                    Confianza: {fixed(aiClassification.confidenceScore * 100, 0)}%
                  </span>
                </div>
                <div className="space-y-1">
                  <span className="label text-ink block">Resumen ejecutivo IA:</span>
                  <p className="text-ink leading-relaxed text-xs">{aiClassification.executiveSummary}</p>
                </div>
                <div className="space-y-1 pt-1.5 border-t border-brand/30">
                  <span className="label text-ink block">Canal de transmisión:</span>
                  <p className="text-muted leading-relaxed text-xs">{aiClassification.transmissionChannel}</p>
                </div>
                <div className="space-y-1 pt-1.5 border-t border-brand/30">
                  <span className="label text-ink block">Consenso de Mercado:</span>
                  <p className="text-muted leading-relaxed text-xs">{aiClassification.marketConsensus}</p>
                </div>
              </div>
            ) : (
              <>
                <div className="space-y-1">
                  <span className="label text-brand font-semibold block">
                    Marco de política económica:
                  </span>
                  <p className="text-ink leading-relaxed text-xs">
                    {extended.leadAnalysis}
                  </p>
                </div>

                <div className="space-y-1 pt-1.5 border-t border-brand/30">
                  <span className="label text-ink block">
                    Mecanismo de transmisión financiera:
                  </span>
                  <p className="text-muted leading-relaxed text-xs">
                    {extended.transmissionChannel}
                  </p>
                </div>

                <div className="space-y-1 pt-1.5 border-t border-brand/30">
                  <span className="label text-ink block">
                    Visión de mesas de dinero (consenso):
                  </span>
                  <p className="text-muted leading-relaxed text-xs">
                    {extended.marketConsensus}
                  </p>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Footer: Affected Assets y Sentiment */}
      <div className="pt-2 flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="label text-[11px]">Activos con impacto:</span>
          {(aiClassification ? aiClassification.affectedAssets : news.affectedAssets).map((asset) => (
            <span
              key={asset}
              className="px-2.5 py-0.5 num text-[11px] font-semibold bg-sunken text-ink rounded-full border border-line"
            >
              {asset}
            </span>
          ))}
        </div>

        <span className={`text-xs font-semibold flex items-center gap-1 ${
          activeSentiment === 'bullish'
            ? 'text-up'
            : activeSentiment === 'bearish'
            ? 'text-down'
            : 'text-faint'
        }`}>
          {activeSentiment === 'bullish' ? (
            <>
              <TrendingUp size={13} />
              Sesgo alcista
            </>
          ) : (
            <>
              <TrendingDown size={13} />
              Sesgo bajista / neutro
            </>
          )}
        </span>
      </div>
    </Card>
  );
};
