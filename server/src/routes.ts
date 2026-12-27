import { Router, Request, Response } from 'express';
import { DolarService } from './modules/dolar/DolarService';
import { getBreachHistory } from './modules/dolar/dollarHistory';
import { MacroService } from './modules/macro/MacroService';
import { RatesService } from './modules/rates/RatesService';
import { MarketsService } from './modules/markets/MarketsService';
import { BondDetailService } from './modules/bonds/BondDetailService';
import { PoliticalService } from './modules/political/PoliticalService';
import { NewsService } from './modules/news/NewsService';
import { LlmService } from './modules/llm/application/LlmService';
import { NewsletterService } from './modules/newsletter/NewsletterService';
import { EmailDispatcherService } from './modules/newsletter/EmailDispatcherService';
import { ReportExporterService } from './modules/reports/ReportExporterService';
import { globalCache } from './core/cache/MemoryCache';
import { globalApiRateLimiter, llmApiRateLimiter } from './core/middleware/RateLimiter';
import {
  requireAdminKey,
  verifyUnsubscribeToken,
  escapeHtml,
} from './core/middleware/AdminAuth';
import { QuotesHistoryRepository } from './core/database/repositories/QuotesHistoryRepository';
import { AiNewsArchiveRepository } from './core/database/repositories/AiNewsArchiveRepository';
import { MacroSeriesRepository } from './core/database/repositories/MacroSeriesRepository';
import { DatabaseConnection } from './core/database/DatabaseConnection';

export const v1Router = Router();

/**
 * Función auxiliar para extraer mensajes de error de forma segura (sin tipo any)
 */
function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message;
  if (typeof error === 'string') return error;
  return 'Error interno no especificado';
}

// Apply global rate limiting to all standard v1 endpoints (120 req/min)
v1Router.use(globalApiRateLimiter);

// Health Check & Cache Telemetry
v1Router.get('/health', async (_req: Request, res: Response) => {
  try {
    const [totalQuotes, totalNews, llmStatus] = await Promise.all([
      QuotesHistoryRepository.getTotalRecordsCount(),
      AiNewsArchiveRepository.getArchiveCount(),
      LlmService.getEngineStatus(),
    ]);

    res.json({
      status: 'ok',
      service: 'Peso Argentino Core API v1',
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      cache: globalCache.getStats(),
      database: {
        engine: DatabaseConnection.getEngineName(),
        configured: DatabaseConnection.isConfigured(),
        totalQuoteRecords: totalQuotes,
        totalClassifiedNews: totalNews,
      },
      llm: llmStatus,
      rateLimiting: {
        globalLimit: '120 req/min',
        llmLimit: '15 req/min',
      },
    });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

// 1. Dashboard Metrics (Unified Endpoint)
v1Router.get('/dashboard/metrics', async (_req: Request, res: Response) => {
  try {
    const [quotes, macro] = await Promise.all([
      DolarService.getQuotes(),
      MacroService.getOverview(),
    ]);

    res.json({ success: true, data: { quotes, macro } });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

// 2. Dólar Spot & Histórico Persistente en Neon PostgreSQL
v1Router.get('/dolar/quotes', async (_req: Request, res: Response) => {
  try {
    const data = await DolarService.getQuotes();
    res.json({ success: true, count: data.length, data });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.get('/dolar/breach-history', async (_req: Request, res: Response) => {
  try {
    const data = await getBreachHistory();
    if (!data) {
      res.status(503).json({ success: false, error: 'ArgentinaDatos no respondió' });
      return;
    }
    res.json({ success: true, count: data.length, data });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.get('/dolar/history/:type', async (req: Request, res: Response) => {
  try {
    const type = req.params.type || 'blue';
    const limit = Number(req.query.limit) || 30;
    const timeframe = req.query.timeframe as string | undefined;
    const history = await DolarService.getHistory(type, limit, timeframe);
    res.json({ success: true, count: history.length, quoteType: type, timeframe: timeframe || 'custom', data: history });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

// 3. Macro Indicadores & Series Históricas
v1Router.get('/macro/overview', async (_req: Request, res: Response) => {
  try {
    const data = await MacroService.getOverview();
    res.json({ success: true, data });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.get('/macro/series', async (_req: Request, res: Response) => {
  try {
    const series = await MacroSeriesRepository.getAvailableSeries();
    res.json({ success: true, count: series.length, data: series });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.get('/macro/series/:code', async (req: Request, res: Response) => {
  try {
    const code = String(req.params.code);
    if (MacroService.hasMonthlySeries(code)) {
      const data = await MacroService.getMonthlySeries(code);
      if (!data) {
        res.status(503).json({ success: false, error: 'El BCRA no respondió' });
        return;
      }
      res.json({ success: true, count: data.length, seriesCode: code, data });
      return;
    }
    const limit = Number(req.query.limit) || 120;
    const series = await MacroSeriesRepository.getSeries(code, limit);
    res.json({ success: true, count: series.length, seriesCode: code, data: series });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

// 4. Tasas de Interés
v1Router.get('/rates/plazos-fijos', async (_req: Request, res: Response) => {
  try {
    const data = await RatesService.getPlazosFijos();
    res.json({ success: true, count: data.length, data });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.get('/rates/comparison', async (_req: Request, res: Response) => {
  try {
    const data = await RatesService.getComparison();
    if (!data) {
      res.status(503).json({ success: false, error: 'ArgentinaDatos no respondió' });
      return;
    }
    res.json({ success: true, count: data.options.length, data });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

// 5. Mercado de Capitales & Análisis
v1Router.get('/markets/assets', async (_req: Request, res: Response) => {
  try {
    const data = await MarketsService.getMarketOverview();
    res.json({ success: true, data });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.get('/markets/analysis/:ticker', async (req: Request, res: Response) => {
  try {
    const ticker = req.params.ticker || 'GGAL';
    const analysis = await MarketsService.getAssetAnalysis(ticker);
    if (!analysis) {
      res.status(404).json({ success: false, error: 'No tenemos ese activo' });
      return;
    }
    res.json({ success: true, data: analysis });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

// 6. Detalle de Bonos (AL30 / GD30)
v1Router.get('/bonds/:ticker', async (req: Request, res: Response) => {
  try {
    const ticker = req.params.ticker || 'AL30';
    const data = await BondDetailService.getBondDetail(ticker);
    if (!data) {
      res.status(404).json({ success: false, error: 'No hay precio disponible para ese bono' });
      return;
    }
    res.json({ success: true, data });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

// 7. Político & RIGI
v1Router.get('/political/overview', async (_req: Request, res: Response) => {
  try {
    const data = await PoliticalService.getOverview();
    res.json({ success: true, data });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

// 8. Intelligence & Noticias (Edición Diaria en Memoria RAM)
v1Router.get('/news/feed', async (_req: Request, res: Response) => {
  try {
    const feed = await NewsService.getNewsFeed();
    res.json({
      success: true,
      editionDate: feed.editionDate,
      editionFormatted: feed.editionFormatted,
      totalNews: feed.totalNews,
      nationalCount: feed.nationalCount,
      internationalCount: feed.internationalCount,
      data: feed.news,
    });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

// 9. Inteligencia Artificial (LLM / NLP) con Rate Limiting Estricto (15 req/min)
v1Router.get('/llm/status', async (_req: Request, res: Response) => {
  try {
    const status = await LlmService.getEngineStatus();
    res.json({ success: true, data: status });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.post('/llm/classify', llmApiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { title, summary, source } = req.body || {};
    if (!title) {
      return res.status(400).json({ success: false, error: 'Título requerido para clasificación' });
    }
    const result = await LlmService.classify({ title, summary: summary || '', source });
    res.json({ success: true, data: result });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.post('/llm/chat', llmApiRateLimiter, async (req: Request, res: Response) => {
  try {
    const { messages, macroContext } = req.body || {};
    if (!messages || !Array.isArray(messages)) {
      return res.status(400).json({ success: false, error: 'Array de mensajes requerido' });
    }
    const response = await LlmService.chat(messages, macroContext);
    res.json({ success: true, data: response });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

// 10. Telemetría de Base de Datos Neon PostgreSQL
v1Router.get('/database/stats', async (_req: Request, res: Response) => {
  try {
    const [quotesHistoryCount, aiNewsArchiveCount] = await Promise.all([
      QuotesHistoryRepository.getTotalRecordsCount(),
      AiNewsArchiveRepository.getArchiveCount(),
    ]);

    res.json({
      success: true,
      data: {
        engine: DatabaseConnection.getEngineName(),
        configured: DatabaseConnection.isConfigured(),
        quotesHistoryCount,
        aiNewsArchiveCount,
      },
    });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

// 11. Newsletter Institucional "Briefing Financiero"
v1Router.post('/newsletter/subscribe', async (req: Request, res: Response) => {
  try {
    const { email, frequency, includeBreakingAlerts, topics, source } = req.body || {};
    const result = await NewsletterService.subscribe({
      email,
      frequency,
      includeBreakingAlerts,
      topics,
      source,
    });
    res.json(result);
  } catch (error: unknown) {
    res.status(500).json({ success: false, message: getErrorMessage(error) });
  }
});

v1Router.post('/newsletter/unsubscribe', async (req: Request, res: Response) => {
  try {
    const { email, token } = req.body || {};
    if (!verifyUnsubscribeToken(String(email || ''), String(token || ''))) {
      res.status(403).json({
        success: false,
        message: 'El enlace de baja no es válido. Usá el enlace que llega en el correo.',
      });
      return;
    }
    const result = await NewsletterService.unsubscribe(email);
    res.json(result);
  } catch (error: unknown) {
    res.status(500).json({ success: false, message: getErrorMessage(error) });
  }
});

v1Router.get('/newsletter/stats', async (_req: Request, res: Response) => {
  try {
    const stats = await NewsletterService.getStats();
    res.json({ success: true, data: stats });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.get('/newsletter/sample-preview', async (req: Request, res: Response) => {
  try {
    const options = NewsletterService.parsePreviewQuery(req.query);
    const preview = await NewsletterService.getPreview(options.frequency, options.topics);
    if (!preview) {
      res.status(503).json({ success: false, error: 'No hay datos suficientes para armar el informe' });
      return;
    }
    res.json({ success: true, data: preview });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.post('/newsletter/dispatch', requireAdminKey, async (req: Request, res: Response) => {
  try {
    const { email } = req.body || {};
    const result = await EmailDispatcherService.dispatchEmail(email);
    res.json(result);
  } catch (error: unknown) {
    res.status(500).json({ success: false, message: getErrorMessage(error) });
  }
});

v1Router.get('/newsletter/download-html', async (req: Request, res: Response) => {
  try {
    const options = NewsletterService.parsePreviewQuery(req.query);
    const preview = await NewsletterService.getPreview(options.frequency, options.topics);
    if (!preview) {
      res.status(503).json({ success: false, error: 'No hay datos suficientes para armar el informe' });
      return;
    }
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="cierre-peso-argentino.html"'
    );
    res.send(preview.html);
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.get('/newsletter/unsubscribe-direct', async (req: Request, res: Response) => {
  try {
    const email = String(req.query.email || '').trim();
    const token = String(req.query.token || '').trim();
    const isValidLink = verifyUnsubscribeToken(email, token);

    const isDone = isValidLink && (await NewsletterService.unsubscribe(email)).success;

    const safeEmail = escapeHtml(email || 'registrada');
    const title = isDone ? 'Desuscripción Confirmada' : isValidLink ? 'No pudimos darte de baja' : 'Enlace de baja no válido';
    const bodyText = isDone
      ? `Tu dirección <strong>${safeEmail}</strong> ha sido dada de baja exitosamente del Briefing Financiero diario. Ya no recibirás más correos periódicos.`
      : isValidLink
      ? 'Hubo un problema al guardar el cambio. Volvé a abrir el enlace en unos minutos.'
      : 'No pudimos procesar la baja porque el enlace está incompleto o no es válido. Usá el enlace que aparece al pie del correo.';

    res.status(isDone ? 200 : isValidLink ? 503 : 400);
    res.setHeader('Content-Type', 'text/html; charset=utf-8');
    res.send(`<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="utf-8">
  <title>${title} - Peso Argentino Intelligence</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
</head>
<body style="margin: 0; padding: 0; background-color: #0b1329; color: #f8fafc; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; display: flex; align-items: center; justify-content: center; min-height: 100vh;">
  <div style="max-width: 480px; width: 90%; background-color: #0f172a; border: 1px solid rgba(251, 191, 36, 0.3); border-radius: 16px; padding: 36px 28px; text-align: center; box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);">
    <div style="font-size: 24px; font-weight: 800; color: #ffffff; margin-bottom: 8px;">
      PESO ARGENTINO <span style="color: #fbbf24; font-weight: 300;">INTELLIGENCE</span>
    </div>
    <div style="width: 48px; height: 48px; background-color: rgba(34, 197, 94, 0.15); border-radius: 50%; display: flex; align-items: center; justify-content: center; margin: 20px auto; color: #22c55e; font-size: 24px;">
      ${isDone ? '✓' : '!'}
    </div>
    <h1 style="font-size: 18px; font-weight: bold; margin-bottom: 12px; color: #ffffff;">
      ${title}
    </h1>
    <p style="font-size: 13px; color: #94a3b8; line-height: 1.6; margin-bottom: 24px;">
      ${bodyText}
    </p>
    <a href="/" style="display: inline-block; background-color: #fbbf24; color: #0b1329; font-weight: bold; font-size: 13px; padding: 10px 20px; border-radius: 10px; text-decoration: none; transition: opacity 0.2s;">
      Volver al Monitor en Vivo
    </a>
  </div>
</body>
</html>`);
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.post('/newsletter/dispatch-batch', requireAdminKey, async (_req: Request, res: Response) => {
  try {
    const report = await EmailDispatcherService.dispatchDue();
    res.json({ success: true, data: report });
  } catch (error: unknown) {
    res.status(500).json({ success: false, message: getErrorMessage(error) });
  }
});

// 12. Centro de Exportación de Reportes Institucionales
v1Router.get('/reports/export-csv', async (_req: Request, res: Response) => {
  try {
    const csv = await ReportExporterService.generateMarketCsv();
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader(
      'Content-Disposition',
      'attachment; filename="peso-argentino-monitor-mercado.csv"'
    );
    res.send(csv);
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});

v1Router.get('/reports/dossier-preview', async (_req: Request, res: Response) => {
  try {
    const data = await ReportExporterService.getDossierData();
    res.json({ success: true, data });
  } catch (error: unknown) {
    res.status(500).json({ success: false, error: getErrorMessage(error) });
  }
});


