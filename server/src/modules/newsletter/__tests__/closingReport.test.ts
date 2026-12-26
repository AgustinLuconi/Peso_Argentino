import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Indicator, MacroOverviewDto } from '../../macro/MacroService';
import { NO_HISTORY } from '../../markets/historyMetrics';
import type { MarketAssetDto } from '../../markets/MarketsService';
import { buildClosingReport, ClosingData } from '../closingReport';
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

const point = (value: number, previous: number, date: string): Indicator => ({ value, previous, date, series: [previous, value] });

const NO_MACRO: MacroOverviewDto = {
  version: 2,
  countryRisk: null,
  monthlyInflation: null,
  yearlyInflation: null,
  expectedInflation: null,
  nextInflationDate: null,
  uva: null,
  reserves: null,
  monetaryBase: null,
  publicCash: null,
  bankCash: null,
  bankAccounts: null,
  privateUsdDeposits: null,
  rates: { deposits30: null, badlar: null, tm20: null, tamar: null },
};

const base: ClosingData = {
  now: new Date('2026-12-23T20:30:00Z'),
  dollars: [
    { type: 'mayorista', buyPrice: 1620, sellPrice: 1629, variation24h: 0.1, isImplied: false },
    { type: 'ccl', buyPrice: 1748.8, sellPrice: 1751.3, variation24h: null, isImplied: false },
    { type: 'mep', buyPrice: 1664.79, sellPrice: 1664.79, variation24h: 0, isImplied: true },
  ],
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
  macro: {
    ...NO_MACRO,
    reserves: point(52115, 52131, '2026-12-22'),
    countryRisk: point(791, 800, '2026-12-23'),
    nextInflationDate: '2027-01-14',
  },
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

  it('un MEP calculado con el AL30 muestra un solo precio y lo aclara', () => {
    const row = section(base, 'Dólar')?.rows.find((r) => r.label === 'MEP');
    expect(row?.cells).toEqual(['', '$ 1.664,79']);
    expect(row?.note).toBe('Calculado con el AL30');
  });

  it('omite lo que no tiene dato', () => {
    const empty: ClosingData = {
      ...base,
      dollars: [],
      markets: { indices: [], assets: [] },
      macro: NO_MACRO,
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

describe('Enlace de baja', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('es una dirección completa', () => {
    vi.stubEnv('NEWSLETTER_ADMIN_KEY', 'prueba');
    vi.stubEnv('PUBLIC_BACKEND_URL', '');
    vi.stubEnv('RENDER_EXTERNAL_URL', 'https://ejemplo.onrender.com');
    expect(unsubscribeUrlFor('a@b.com')).toMatch(/^https:\/\/ejemplo\.onrender\.com\/api\/v1\/newsletter\/unsubscribe-direct\?email=a%40b\.com&token=[0-9a-f]{64}$/);
  });
});
