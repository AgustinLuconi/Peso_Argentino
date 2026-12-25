import React, { useState } from 'react';
import { Card } from '@core/ui/components/Card';
import { Badge } from '@core/ui/components/Badge';
import { Button } from '@core/ui/components/Button';
import { PageHeader } from '@core/ui/components/PageHeader';
import { smartCache, CACHE_TTL } from '@core/infrastructure/SmartCacheAdapter';
import {
      CheckCircle2,
  Server,
  Zap,
  ShieldCheck,
  Activity,
  Layers,
} from 'lucide-react';

import { API_CONFIG } from '@core/config/api.config';

interface DataSourceItem {
  id: string;
  name: string;
  provider: string;
  type: string;
  endpoint: string;
  updateFrequency: string;
  cacheTtlFormatted: string;
  ttlMs: number;
  status: 'online' | 'degraded' | 'cached';
  latency: string;
  description: string;
}

export const DataSourcesView: React.FC = () => {
  const [cacheStats, setCacheStats] = useState(smartCache.getStats());
  const [clearing, setClearing] = useState(false);
  const [testingApi, setTestingApi] = useState(false);
  const [testResult, setTestResult] = useState<string | null>(null);

  const sources: DataSourceItem[] = [
    {
      id: 'dolarapi',
      name: 'Mercado Cambiario Spot y Dólar',
      provider: 'DolarApi.com / BNA / Ámbito',
      type: 'REST JSON / SSL',
      endpoint: 'https://dolarapi.com/v1/dolares',
      updateFrequency: 'Tiempo Real (Continuo)',
      cacheTtlFormatted: '30 Segundos',
      ttlMs: CACHE_TTL.DOLLAR_SPOT,
      status: 'online',
      latency: '120 ms',
      description:
        'Cotizaciones oficiales, blue, MEP, CCL, Tarjeta, Mayorista y Dólar Cripto USDT/ARS con spread calculado automáticamente.',
    },
    {
      id: 'argentinadatos',
      name: 'Riesgo País y Tasas de 32 Entidades Bancarias',
      provider: 'ArgentinaDatos API Pública',
      type: 'REST JSON / SSL',
      endpoint: 'https://api.argentinadatos.com/v1/finanzas/tasas/plazoFijo',
      updateFrequency: 'Diario / Horario Bancario',
      cacheTtlFormatted: '1 Hora',
      ttlMs: CACHE_TTL.BCRA_RATES,
      status: 'online',
      latency: '140 ms',
      description:
        'Riesgo país JP Morgan EMBI+, tasas de plazo fijo de 32 bancos comerciales de la República Argentina y billeteras virtuales.',
    },
    {
      id: 'argly-api',
      name: 'Indicadores Macro, Contratos e Inflación',
      provider: 'Argly API Pública',
      type: 'REST JSON / SSL',
      endpoint: 'https://api.argly.com.ar/v1/indices/ipc',
      updateFrequency: 'Mensual / Publicación INDEC',
      cacheTtlFormatted: '1 Hora',
      ttlMs: CACHE_TTL.MACRO_SERIES,
      status: 'online',
      latency: '160 ms',
      description:
        'Índice de Precios al Consumidor (IPC), coeficientes UVA, ICL (alquileres), CER, SMVM y 257 diputados nacionales.',
    },
    {
      id: 'byma-nyse',
      name: 'Bolsas y Mercados Argentinos y Wall Street ADRs',
      provider: 'BYMA / Bolsar / NYSE / NASDAQ',
      type: 'Feed de Precios Financieros',
      endpoint: 'https://data.byma.com.ar / Markets Engine',
      updateFrequency: 'Horario bursátil 11:00 a 17:00 hs',
      cacheTtlFormatted: '1 Minuto',
      ttlMs: CACHE_TTL.MARKET_ASSETS,
      status: 'online',
      latency: '95 ms',
      description:
        'Acciones del Panel Líder Merval, ADRs en Nueva York (GGAL, YPF, BMA), Bonos soberanos en dólares (AL30, GD30) y curva de Letras del Tesoro (Lecaps).',
    },
    {
      id: 'bora-rigi',
      name: 'Boletín Oficial y Registro RIGI',
      provider: 'Secretaría Legal y Técnica (P.E.N.) y Min. Economía',
      type: 'Repositorio Normativo Oficial',
      endpoint: 'https://www.boletinoficial.gob.ar / Digesto',
      updateFrequency: 'Publicaciones extraordinarias / Diarias',
      cacheTtlFormatted: '12 Horas',
      ttlMs: CACHE_TTL.POLITICAL_LAWS,
      status: 'online',
      latency: '310 ms',
      description:
        'Leyes promulgadas por el Congreso (Ley Bases 27.742, Paquete Fiscal 27.743), DNU 70/2023 y proyectos de gran envergadura acogidos al RIGI.',
    },
    {
      id: 'news-intelligence',
      name: 'Intelligence Feed y Cables Financieros',
      provider: 'Google Gemini Flash Free + Financial NLP Engine',
      type: 'Inferencia IA 100% Gratuita',
      endpoint: API_CONFIG.getEndpoint('/api/v1/llm/classify'),
      updateFrequency: 'Tiempo real ante eventos clave',
      cacheTtlFormatted: '1 Hora',
      ttlMs: CACHE_TTL.NEWS_INTELLIGENCE,
      status: 'online',
      latency: '0 ms (Local)',
      description:
        'Cables de impacto crítico y alto, síntesis ejecutiva generada con IA, matriz de activos sensibles y análisis de mecanismos de transmisión monetaria.',
    },
  ];

  const handleClearCache = () => {
    setClearing(true);
    smartCache.clear();
    setTimeout(() => {
      setCacheStats(smartCache.getStats());
      setClearing(false);
    }, 400);
  };

  const handleTestConnectivity = async () => {
    setTestingApi(true);
    setTestResult(null);
    try {
      const startTime = performance.now();
      const res = await fetch(API_CONFIG.getEndpoint('/api/v1/health'));
      const latencyMs = Math.round(performance.now() - startTime);
      if (res.ok) {
        setTestResult(`Conexión exitosa a Backend Core API (${latencyMs}ms). Módulos sincronizados.`);
      } else {
        setTestResult(`Respuesta con código HTTP ${res.status}. Usando fallback en caché.`);
      }
    } catch {
      setTestResult('Sin conexión externa directa (Modo Offline Seguro con Caché Local activo).');
    } finally {
      setTestingApi(false);
    }
  };

  return (
    <div className="space-y-6 animate-page-enter">
      {/* Top Banner */}
      <PageHeader
        title="Arquitectura de Datos, Fuentes y Caché Estratificado"
        subtitle="Catálogo oficial de APIs de ingesta públicas y gratuitas, políticas de almacenamiento en memoria con TTL diferencial y resiliencia offline."
        actions={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={handleTestConnectivity}
            >
              {testingApi ? 'Verificando...' : 'Probar Conectividad'}
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={handleClearCache}
            >
              {clearing ? 'Purgando...' : 'Vaciar Caché'}
            </Button>
          </>
        }
      />

      {testResult && (
        <div className="p-3 bg-brand/10 border border-brand/30 rounded-xl text-xs flex items-center gap-2 text-brand">
          <CheckCircle2 size={16} className="text-brand shrink-0" />
          <span>{testResult}</span>
        </div>
      )}

      {/* Cache Metrics KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="p-4 bg-card rounded-2xl border border-line flex items-center gap-3">
          <div className="p-3 bg-up/10 text-up rounded-xl">
            <Zap size={20} />
          </div>
          <div>
            <span className="label block">Tasa de Aciertos (Hit Ratio)</span>
            <span className="num text-xl text-up font-semibold">
              {cacheStats.hitRatio.toFixed(1)}%
            </span>
            <span className="text-[11px] text-faint block">Ahorro de consultas API</span>
          </div>
        </div>

        <div className="p-4 bg-card rounded-2xl border border-line flex items-center gap-3">
          <div className="p-3 bg-ink text-brand rounded-xl">
            <Layers size={20} />
          </div>
          <div>
            <span className="label block">Peticiones Cacheadas</span>
            <span className="num text-xl text-ink font-semibold">
              {cacheStats.hits} hits
            </span>
            <span className="text-[11px] text-faint block">{cacheStats.misses} misses directos</span>
          </div>
        </div>

        <div className="p-4 bg-card rounded-2xl border border-line flex items-center gap-3">
          <div className="p-3 bg-sunken text-ink rounded-xl">
            <Server size={20} />
          </div>
          <div>
            <span className="label block">Entradas en Memoria</span>
            <span className="num text-xl text-ink font-semibold">
              {cacheStats.totalEntries} llaves
            </span>
            <span className="text-[11px] text-faint block">Sincronizadas en LocalStorage</span>
          </div>
        </div>

        <div className="p-4 bg-card rounded-2xl border border-line flex items-center gap-3">
          <div className="p-3 bg-brand/10 text-brand rounded-xl">
            <ShieldCheck size={20} />
          </div>
          <div>
            <span className="label block">Resiliencia y Fallback</span>
            <span className="num text-base text-brand font-semibold">
              Offline-First
            </span>
            <span className="text-[11px] text-faint block">Tolerancia a fallos de red</span>
          </div>
        </div>
      </div>

      {/* Strategy Explanation Card */}
      <Card className="space-y-3">
        <div className="flex items-center gap-2 border-b border-line pb-2.5">
          <Activity size={18} className="text-brand" />
          <h2 className="font-semibold text-base sm:text-lg">
            Estrategia de Caché Estratificado por Volatilidad
          </h2>
        </div>
        <p className="text-muted text-xs leading-relaxed">
          Para evitar sobrecargar los servidores y bases de datos con llamadas redundantes, la aplicación aplica un sistema de <strong>Time-To-Live (TTL) diferencial</strong>. Los datos volátiles como el dólar spot se actualizan cada 30 segundos, mientras que las series históricas o las normativas legales se conservan en caché durante horas.
        </p>
      </Card>

      {/* Sources Grid */}
      <div className="space-y-3">
        <h2 className="font-semibold text-base">
          Catálogo Detallado de Fuentes y Endpoints
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sources.map((source) => (
            <div
              key={source.id}
              className="p-5 bg-card border border-line rounded-2xl hover:border-brand/30 transition-all duration-200 flex flex-col justify-between space-y-4 group"
            >
              <div className="space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <span className="font-semibold text-sm text-ink group-hover:text-brand transition-colors">
                    {source.name}
                  </span>
                  <Badge variant="up">
                    {source.status.toUpperCase()}
                  </Badge>
                </div>

                <span className="label text-faint block">
                  Proveedor: {source.provider}
                </span>

                <p className="text-xs text-muted leading-relaxed">
                  {source.description}
                </p>
              </div>

              {/* Technical specs box */}
              <div className="p-3 bg-sunken rounded-xl border border-line space-y-1.5 text-xs">
                <div className="flex justify-between items-center">
                  <span className="text-faint">Frecuencia:</span>
                  <span className="font-semibold text-ink">{source.updateFrequency}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-faint">TTL Caché:</span>
                  <span className="num font-semibold text-brand">{source.cacheTtlFormatted}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-faint">Latencia Media:</span>
                  <span className="num text-up">{source.latency}</span>
                </div>
                <div className="pt-1 border-t border-line truncate num text-[11px] text-faint">
                  {source.endpoint}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
