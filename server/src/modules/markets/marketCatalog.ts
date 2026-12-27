import { Data912HistoryKind, Data912Panel } from './marketSources';
import { SOVEREIGN_BONDS } from './bondMath';

export type MarketCategory =
  | 'panel-lider'
  | 'panel-general'
  | 'adrs'
  | 'cedears'
  | 'bonos-usd'
  | 'bonos-pesos'
  | 'bonos-extranjeros'
  | 'commodities'
  | 'cripto-divisas';

/** Qué activos se muestran y dónde se busca cada uno. Acá no hay precios. */
export interface AssetDefinition {
  readonly ticker: string;
  readonly name: string;
  readonly category: MarketCategory;
  readonly currency: 'ARS' | 'USD';
  /** `percent`: el valor es una tasa, no un precio. */
  readonly unit?: 'percent';
  readonly data912?: { readonly panel: Data912Panel; readonly symbol: string };
  readonly history?: { readonly kind: Data912HistoryKind; readonly symbol: string };
  readonly yahoo?: string;
  /** Moneda que debe informar Yahoo. Evita mostrar dólares como si fueran pesos. */
  readonly yahooCurrency?: string;
  readonly yahooScale?: number;
  /** Código de moneda en DolarApi y cantidad de unidades cotizadas. */
  readonly fx?: { readonly code: string; readonly units: number };
  /** AAAA-MM-DD */
  readonly maturity?: string;
  readonly law?: 'ARGENTINA' | 'NEW_YORK';
}

type Row = readonly [ticker: string, name: string];

const PANEL_LIDER: readonly Row[] = [
  ['GGAL', 'Grupo Financiero Galicia'],
  ['YPFD', 'YPF'],
  ['PAMP', 'Pampa Energía'],
  ['BMA', 'Banco Macro'],
  ['CEPU', 'Central Puerto'],
  ['TXAR', 'Ternium Argentina'],
  ['ALUA', 'Aluar'],
  ['EDN', 'Edenor'],
  ['CRES', 'Cresud'],
  ['TGSU2', 'Transportadora de Gas del Sur'],
  ['TGNO4', 'Transportadora de Gas del Norte'],
  ['TRAN', 'Transener'],
  ['VALO', 'Banco de Valores'],
  ['SUPV', 'Grupo Supervielle'],
  ['BYMA', 'Bolsas y Mercados Argentinos'],
  ['COME', 'Sociedad Comercial del Plata'],
  ['LOMA', 'Loma Negra'],
  ['BBAR', 'Banco BBVA Argentina'],
  ['TECO2', 'Telecom Argentina'],
  ['IRSA', 'IRSA'],
  ['METR', 'MetroGAS'],
];

const PANEL_GENERAL: readonly Row[] = [
  ['A3', 'A3 Mercados'],
  ['AGRO', 'Agrometal'],
  ['AUSO', 'Autopistas del Sol'],
  ['BHIP', 'Banco Hipotecario'],
  ['BOLT', 'Boldt'],
  ['BPAT', 'Banco Patagonia'],
  ['CADO', 'Carlos Casado'],
  ['CAPX', 'Capex'],
  ['CARC', 'Carboclor'],
  ['CECO2', 'Central Costanera'],
  ['CELU', 'Celulosa Argentina'],
  ['CGPA2', 'Camuzzi Gas Pampeana'],
  ['CTIO', 'Consultatio'],
  ['CVH', 'Cablevisión Holding'],
  ['DGCU2', 'Distribuidora de Gas Cuyana'],
  ['DOME', 'Domec'],
  ['ECOG', 'Ecogas'],
  ['FERR', 'Ferrum'],
  ['FIPL', 'Fiplasto'],
  ['GAMI', 'B-Gaming'],
  ['GARO', 'Garovaglio y Zorraquín'],
  ['GBAN', 'Naturgy BAN'],
  ['GCDI', 'GCDI'],
  ['GCLA', 'Grupo Clarín'],
  ['GRIM', 'Grimoldi'],
  ['HARG', 'Holcim Argentina'],
  ['HAVA', 'Havanna Holding'],
  ['INTR', 'Compañía Introductora de Buenos Aires'],
  ['INVJ', 'Inversora Juramento'],
  ['LEDE', 'Ledesma'],
  ['LONG', 'Longvie'],
  ['MIRG', 'Mirgor'],
  ['MOLA', 'Molinos Agro'],
  ['MOLI', 'Molinos Río de la Plata'],
  ['MORI', 'Morixe'],
  ['OEST', 'Grupo Concesionario del Oeste'],
  ['PATA', 'Importadora y Exportadora de la Patagonia'],
  ['POLL', 'Polledo'],
  ['RICH', 'Laboratorios Richmond'],
  ['RIGO', 'Rigolleau'],
  ['ROSE', 'Instituto Rosenbusch'],
  ['SAMI', 'San Miguel'],
  ['SEMI', 'Molinos Juan Semino'],
];

const ADRS: readonly Row[] = [
  ['GGAL', 'Grupo Financiero Galicia'],
  ['YPF', 'YPF'],
  ['BMA', 'Banco Macro'],
  ['BBAR', 'Banco BBVA Argentina'],
  ['SUPV', 'Grupo Supervielle'],
  ['PAM', 'Pampa Energía'],
  ['CEPU', 'Central Puerto'],
  ['TGS', 'Transportadora de Gas del Sur'],
  ['EDN', 'Edenor'],
  ['CRESY', 'Cresud'],
  ['IRS', 'IRSA'],
  ['LOMA', 'Loma Negra'],
  ['TEO', 'Telecom Argentina'],
  ['TS', 'Tenaris'],
  ['TX', 'Ternium'],
];

/** Argentinas que cotizan en Estados Unidos sin ser ADR: están en otro panel de data912. */
const US_LISTED: readonly Row[] = [
  ['MELI', 'Mercado Libre'],
  ['GLOB', 'Globant'],
  ['VIST', 'Vista Energy'],
];

const CEDEARS: readonly Row[] = [
  ['AAPL', 'Apple'],
  ['MSFT', 'Microsoft'],
  ['NVDA', 'Nvidia'],
  ['AMZN', 'Amazon'],
  ['GOOGL', 'Alphabet (Google)'],
  ['META', 'Meta'],
  ['TSLA', 'Tesla'],
  ['MELI', 'Mercado Libre'],
  ['AMD', 'AMD'],
  ['NFLX', 'Netflix'],
  ['INTC', 'Intel'],
  ['GLOB', 'Globant'],
  ['VIST', 'Vista Energy'],
  ['NU', 'Nubank'],
  ['BABA', 'Alibaba'],
  ['KO', 'Coca-Cola'],
  ['MCD', "McDonald's"],
  ['WMT', 'Walmart'],
  ['DISN', 'Disney'],
  ['JPM', 'JPMorgan Chase'],
  ['V', 'Visa'],
  ['BRKB', 'Berkshire Hathaway'],
  ['JNJ', 'Johnson & Johnson'],
  ['PFE', 'Pfizer'],
  ['XOM', 'Exxon Mobil'],
  ['PBR', 'Petrobras'],
  ['VALE', 'Vale'],
  ['B', 'Barrick Mining'],
  ['SPY', 'ETF del S&P 500'],
  ['QQQ', 'ETF del Nasdaq 100'],
  ['DIA', 'ETF del Dow Jones'],
  ['IWM', 'ETF del Russell 2000'],
  ['EEM', 'ETF de mercados emergentes'],
  ['IBIT', 'ETF de Bitcoin'],
];

const PESO_BONDS: readonly (readonly [ticker: string, name: string, maturity: string])[] = [
  ['TZXM7', 'Bono CER cero cupón, marzo 2027', '2027-03-31'],
  ['TZX27', 'Bono CER cero cupón, junio 2027', '2027-06-30'],
  ['TZXD7', 'Bono CER cero cupón, diciembre 2027', '2027-12-15'],
  ['TZX28', 'Bono CER cero cupón, junio 2028', '2028-06-30'],
  ['TX28', 'Boncer 2028 (CER + 2,25%)', '2028-11-09'],
  ['TX31', 'Boncer 2031 (CER + 2,5%)', '2031-11-30'],
  ['DICP', 'Discount en pesos con CER', '2033-12-31'],
  ['PARP', 'Par en pesos con CER', '2038-12-31'],
  ['CUAP', 'Cuasipar en pesos con CER', '2045-12-31'],
];

const BOPREALES: readonly Row[] = [
  ['BPA7D', 'BOPREAL serie 1 A'],
  ['BPB7D', 'BOPREAL serie 1 B'],
  ['BPC7D', 'BOPREAL serie 1 C'],
  ['BPD7D', 'BOPREAL serie 1 D'],
];

const stock =
  (category: 'panel-lider' | 'panel-general') =>
  ([symbol, name]: Row): AssetDefinition => ({
    ticker: symbol,
    name,
    category,
    currency: 'ARS',
    data912: { panel: 'arg_stocks', symbol },
    history: { kind: 'stocks', symbol },
    yahoo: `${symbol}.BA`,
    yahooCurrency: 'ARS',
  });

const usListed =
  (panel: 'usa_adrs' | 'usa_stocks') =>
  ([symbol, name]: Row): AssetDefinition => ({
    ticker: `${symbol} (EE.UU.)`,
    name,
    category: 'adrs',
    currency: 'USD',
    data912: { panel, symbol },
    yahoo: symbol,
    yahooCurrency: 'USD',
  });

const yahooOnly = (
  category: MarketCategory,
  ticker: string,
  name: string,
  yahoo: string,
  extra: Partial<AssetDefinition> = {}
): AssetDefinition => ({ ticker, name, category, currency: 'USD', yahoo, yahooCurrency: 'USD', ...extra });

const LAW_NAME = { ARGENTINA: 'ley argentina', NEW_YORK: 'ley de Nueva York' } as const;

// Chicago cotiza en centavos por bushel; se pasa a dólares por tonelada
const SOY_WHEAT_TONS = 36.7437 / 100;
const CORN_TONS = 39.3683 / 100;

export const ASSET_CATALOG: readonly AssetDefinition[] = [
  ...PANEL_LIDER.map(stock('panel-lider')),
  ...PANEL_GENERAL.map(stock('panel-general')),
  ...ADRS.map(usListed('usa_adrs')),
  ...US_LISTED.map(usListed('usa_stocks')),
  ...CEDEARS.map(
    ([symbol, name]): AssetDefinition => ({
      ticker: `${symbol} (CEDEAR)`,
      name,
      category: 'cedears',
      currency: 'ARS',
      data912: { panel: 'arg_cedears', symbol },
      history: { kind: 'cedears', symbol },
      yahoo: `${symbol}.BA`,
      yahooCurrency: 'ARS',
    })
  ),
  ...SOVEREIGN_BONDS.map(
    (b): AssetDefinition => ({
      ticker: `${b.ticker}D`,
      name: `${b.ticker.startsWith('GD') ? 'Global' : 'Bonar'} ${b.year}, ${LAW_NAME[b.law]}`,
      category: 'bonos-usd',
      currency: 'USD',
      data912: { panel: 'arg_bonds', symbol: `${b.ticker}D` },
      history: { kind: 'bonds', symbol: `${b.ticker}D` },
      maturity: b.year === 2038 ? '2038-01-09' : `${b.year}-07-09`,
      law: b.law,
    })
  ),
  ...BOPREALES.map(
    ([symbol, name]): AssetDefinition => ({
      ticker: symbol,
      name,
      category: 'bonos-usd',
      currency: 'USD',
      data912: { panel: 'arg_bonds', symbol },
      history: { kind: 'bonds', symbol },
      maturity: '2027-10-31',
      law: 'ARGENTINA',
    })
  ),
  ...PESO_BONDS.map(
    ([symbol, name, maturity]): AssetDefinition => ({
      ticker: symbol,
      name,
      category: 'bonos-pesos',
      currency: 'ARS',
      data912: { panel: 'arg_bonds', symbol },
      history: { kind: 'bonds', symbol },
      maturity,
    })
  ),
  yahooOnly('bonos-extranjeros', 'US5Y', 'Tasa del Tesoro de EE.UU. a 5 años', '^FVX', { unit: 'percent' }),
  yahooOnly('bonos-extranjeros', 'US10Y', 'Tasa del Tesoro de EE.UU. a 10 años', '^TNX', { unit: 'percent' }),
  yahooOnly('bonos-extranjeros', 'US30Y', 'Tasa del Tesoro de EE.UU. a 30 años', '^TYX', { unit: 'percent' }),
  yahooOnly('bonos-extranjeros', 'TLT', 'ETF de bonos del Tesoro a más de 20 años', 'TLT'),
  yahooOnly('bonos-extranjeros', 'IEF', 'ETF de bonos del Tesoro de 7 a 10 años', 'IEF'),
  yahooOnly('bonos-extranjeros', 'SHY', 'ETF de bonos del Tesoro de 1 a 3 años', 'SHY'),
  yahooOnly('bonos-extranjeros', 'EMB', 'ETF de bonos de países emergentes', 'EMB'),
  yahooOnly('commodities', 'SOJA', 'Soja en Chicago, por tonelada', 'ZS=F', { yahooCurrency: 'USX', yahooScale: SOY_WHEAT_TONS }),
  yahooOnly('commodities', 'MAIZ', 'Maíz en Chicago, por tonelada', 'ZC=F', { yahooCurrency: 'USX', yahooScale: CORN_TONS }),
  yahooOnly('commodities', 'TRIGO', 'Trigo en Chicago, por tonelada', 'ZW=F', { yahooCurrency: 'USX', yahooScale: SOY_WHEAT_TONS }),
  yahooOnly('commodities', 'WTI', 'Petróleo WTI, por barril', 'CL=F'),
  yahooOnly('commodities', 'BRENT', 'Petróleo Brent, por barril', 'BZ=F'),
  yahooOnly('commodities', 'ORO', 'Oro, por onza', 'GC=F'),
  yahooOnly('commodities', 'PLATA', 'Plata, por onza', 'SI=F'),
  yahooOnly('commodities', 'GAS', 'Gas natural Henry Hub, por millón de BTU', 'NG=F'),
  yahooOnly('cripto-divisas', 'BTC', 'Bitcoin', 'BTC-USD'),
  yahooOnly('cripto-divisas', 'ETH', 'Ethereum', 'ETH-USD'),
  yahooOnly('cripto-divisas', 'SOL', 'Solana', 'SOL-USD'),
  { ticker: 'EUR', name: 'Euro oficial, venta', category: 'cripto-divisas', currency: 'ARS', fx: { code: 'EUR', units: 1 } },
  { ticker: 'BRL', name: 'Real, venta', category: 'cripto-divisas', currency: 'ARS', fx: { code: 'BRL', units: 1 } },
  { ticker: 'CLP', name: '100 pesos chilenos, venta', category: 'cripto-divisas', currency: 'ARS', fx: { code: 'CLP', units: 100 } },
  { ticker: 'UYU', name: 'Peso uruguayo, venta', category: 'cripto-divisas', currency: 'ARS', fx: { code: 'UYU', units: 1 } },
];
