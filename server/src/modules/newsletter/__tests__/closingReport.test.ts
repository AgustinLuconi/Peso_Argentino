import { afterEach, describe, expect, it, vi } from 'vitest';
import { NO_HISTORY } from '../../markets/historyMetrics';
import type { MarketAssetDto } from '../../markets/MarketsService';
import { buildClosingReport, ClosingData } from '../closingReport';
import { getDollars, parseBcraSeries } from '../closingSources';
import { unsubscribeUrlFor } from '../EmailDispatcherService';
import { renderEmail } from '../emailTemplate';

const asset = (over: Partial<MarketAssetDto>): MarketAssetDto => ({
  ...NO_HISTORY,
  ticker: 'GGAL',
  name: 'Grupo Financiero Galicia',
  category: 'panel-lider',
  currency: 'ARS',
  price: 5605,
  variation24h: 2,
  source: 'data912',
  asOf: '2026-12-23T20:00:00.000Z',
  ...over,
});

const base: ClosingData = {
  now: new Date('2026-12-23T20:30:00Z'),
  dollars: new Map([
    ['mayorista', { buy: 1620, sell: 1629, change: 0.1 }],
    ['contadoconliqui', { buy: 1748.8, sell: 1751.3, change: null }],
  ]),
  bonds: new Map([
    ['AL30', { price: 88550, change: 1 }],
    ['AL30D', { price: 53.19, change: 1 }],
  ]),
  markets: {
    indices: [
      { name: 'S&P Merval en pesos', value: 2848945, currency: 'ARS', variation24h: null, asOf: '2026-12-23T20:00:00.000Z' },
    ],
    assets: [
      asset({}),
      asset({ ticker: 'YPFD', name: 'YPF', variation24h: -1.5 }),
      asset({ ticker: 'BMA', name: '<Macro>', price: null, variation24h: null }),
      asset({ ticker: 'AL30D', name: 'Bonar 2030', category: 'bonos-usd', currency: 'USD', price: 53.19, tirPercent: 13.45 }),
    ],
  },
  bcra: { reserves: { value: 52115, previous: 52131, date: '2026-12-22' } },
  countryRisk: { value: 791, previous: 800, date: '2026-12-23' },
  nextInflation: '2027-01-14',
};

const section = (data: ClosingData, title: string) => buildClosingReport(data).sections.find((s) => s.title === title);

describe('Correo de cierre', () => {
  it('resume el día con las cifras recibidas', () => {
    const { summary, subject } = buildClosingReport(base);
    const text = summary.join(' ');
    expect(text).toContain('la brecha es de 7,5%');
    expect(text).toContain('US$ 52.115 millones al 22/12, US$ 16 millones menos');
    expect(text).toContain('El AL30 rinde 13,5% anual');
    expect(text).not.toContain('Merval');
    expect(subject).toBe('Cierre del 23/12: dólar MEP a $ 1.665 y riesgo país en 791');
  });

  it('calcula el MEP con el AL30 cuando falta una cotización confiable', () => {
    const row = section(base, 'Dólar')?.rows.find((r) => r.label === 'MEP');
    expect(row?.cells).toEqual(['', '$ 1.664,79']);
    expect(row?.change).toBeCloseTo(0, 6);
  });

  it('omite lo que no tiene dato', () => {
    const empty: ClosingData = {
      ...base,
      dollars: new Map(),
      bonds: new Map(),
      markets: { indices: [], assets: [] },
      bcra: {},
      countryRisk: null,
      nextInflation: null,
    };
    const report = buildClosingReport(empty);
    expect(report.sections).toEqual([]);
    expect(report.summary).toEqual([]);
    expect(report.marketOpened).toBeNull();
    expect(section(base, 'Acciones')?.rows.some((r) => r.label === 'BMA')).toBe(false);
  });

  it('reconoce un feriado bursátil', () => {
    expect(buildClosingReport(base).marketOpened).toBe(true);
    expect(buildClosingReport({ ...base, now: new Date('2026-12-25T20:30:00Z') }).marketOpened).toBe(false);
  });

  it('escapa el texto en el HTML y no inventa un enlace de baja', () => {
    const report = { ...buildClosingReport(base), summary: ['<b>x</b>'] };
    const html = renderEmail(report, null);
    expect(html).toContain('&lt;b&gt;x&lt;/b&gt;');
    expect(html).not.toContain('Darme de baja');
  });
});

describe('Fuentes del correo', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('toma el último y el anterior del BCRA', () => {
    const raw = { results: [{ detalle: [{ fecha: '2026-12-22', valor: 52115 }, { fecha: '2026-12-21', valor: 52131 }] }] };
    expect(parseBcraSeries(raw)).toEqual({ date: '2026-12-22', value: 52115, previous: 52131 });
    expect(parseBcraSeries({ results: [] })).toBeNull();
  });

  it('descarta una punta vendedora absurda y compara con el último día publicado', async () => {
    vi.stubGlobal('fetch', async (url: string) => {
      if (url.endsWith('/v1/dolares')) {
        return Response.json([
          { casa: 'bolsa', compra: 1597, venta: 1928.8, fechaActualizacion: '2026-12-24T23:25:00.000Z' },
          { casa: 'blue', compra: 1685, venta: 1705, fechaActualizacion: '2026-12-24T23:25:00.000Z' },
        ]);
      }
      return url.endsWith('/2026/12/22') ? Response.json({ compra: 1680, venta: 1700 }) : new Response('', { status: 404 });
    });
    const quotes = await getDollars();
    expect(quotes.has('bolsa')).toBe(false);
    expect(quotes.get('blue')?.change).toBeCloseTo(0.294, 3);
  });

  it('el enlace de baja es una dirección completa', () => {
    vi.stubEnv('NEWSLETTER_ADMIN_KEY', 'prueba');
    vi.stubEnv('PUBLIC_BACKEND_URL', '');
    vi.stubEnv('RENDER_EXTERNAL_URL', 'https://ejemplo.onrender.com');
    expect(unsubscribeUrlFor('a@b.com')).toMatch(/^https:\/\/ejemplo\.onrender\.com\/api\/v1\/newsletter\/unsubscribe-direct\?email=a%40b\.com&token=[0-9a-f]{64}$/);
  });
});
