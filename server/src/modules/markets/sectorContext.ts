import { MarketCategory } from './marketCatalog';

/** Texto editorial sobre el sector. No sale de datos de mercado ni se actualiza con ellos. */
export interface SectorContext {
  readonly sector: string;
  readonly summary: string;
  readonly drivers: readonly string[];
  readonly risks: readonly string[];
}

const CONTEXTS = {
  banks: {
    sector: 'Bancos y servicios financieros',
    summary:
      'El sector bancario argentino capitaliza la normalización macroeconómica, pasando de prestarle al Estado a intermediar crédito productivo con márgenes netos de interés atractivos y ratios de solvencia elevados.',
    drivers: [
      'Crecimiento exponencial en la demanda de crédito al sector privado en ARS y USD.',
      'Convergencia de tasas y desintermediación crediticia con reactivación de préstamos hipotecarios y comerciales.',
      'Aumento de depósitos privados en moneda extranjera tras regularización de activos.',
    ],
    risks: ['Volatilidad en tasas de interés', 'Evolución de la morosidad crediticia'],
  },
  energy: {
    sector: 'Energía',
    summary:
      'Los activos energéticos y de transporte de hidrocarburos cuentan con fundamentals de clase mundial, costos de extracción competitivos y un horizonte de exportación récord de crudo y gas hacia mercados regionales e internacionales.',
    drivers: [
      'Plan de evacuación de crudo y gas con mega oleoductos Vaca Muerta Sur y gasoductos troncales.',
      'Atracción de inversiones bajo el marco de incentivo a grandes inversiones (RIGI) para proyectos de GNL.',
      'Recomposición tarifaria y tarifas con fórmula de ajuste indexada por inflación mayorista.',
    ],
    risks: ['Fluctuación del precio internacional del crudo WTI/Brent', 'Demoras en infraestructura de transporte'],
  },
  consumer: {
    sector: 'Agroindustria y consumo',
    summary:
      'Compañías con marcas consolidadas y fuerte inserción exportadora se benefician de la simplificación regulatoria y la estabilidad de insumos en moneda constante.',
    drivers: [
      'Apertura de exportaciones y desregulación de aranceles y trabas al comercio exterior.',
      'Reactivación gradual del consumo doméstico ante recuperación del salario real medido en dólares.',
      'Mejores términos de intercambio y cosecha récord proyectada.',
    ],
    risks: ['Factores climáticos en zonas agropecuarias', 'Elasticidad precio en la demanda interna'],
  },
  materials: {
    sector: 'Materiales y construcción',
    summary:
      'Productoras líderes de insumos industriales básicos con balances desendeudados, ideales para capturar la recuperación de la actividad fabril y la construcción.',
    drivers: [
      'Repunte de la obra privada y proyectos mineros e industriales bajo el RIGI.',
      'Posición neta de caja positiva en moneda dura y márgenes EBITDA sólidos.',
      'Exportación de aluminio y acero especial a mercados de América del Norte y Europa.',
    ],
    risks: ['Competencia de importaciones asiáticas', 'Costos energéticos industriales'],
  },
  sovereign: {
    sector: 'Deuda soberana en dólares',
    summary:
      'Los bonos soberanos ofrecen flujos de cupones y amortizaciones en dólares con un carry trade y rendimiento total elevado a medida que el riesgo soberano profundiza su sendero bajista.',
    drivers: [
      'Superávit fiscal primario y financiero sostenido garantizando el ancla de pago del Tesoro.',
      'Compras continuas de divisas por parte del BCRA acumulando reservas netas.',
      'Compresión de spread hacia estándares de créditos emergentes BB/B con paridades en convergencia a 90-100%.',
    ],
    risks: ['Condiciones de liquidez en mercados globales', 'Tasa de la Reserva Federal (Fed)'],
  },
  tech: {
    sector: 'Tecnología y acciones globales',
    summary:
      'Instrumento de dolarización de portafolios con diversificación internacional en las empresas de mayor crecimiento e innovación del planeta.',
    drivers: [
      'Liderazgo en inteligencia artificial generativa, nube pública y comercio electrónico.',
      'Cobertura automática contra la variación del Dólar Contado con Liquidación (CCL).',
      'Flujos de caja libres crecientes y recompras masivas de acciones.',
    ],
    risks: ['Regulaciones antimonopolio', 'Valuaciones exigentes en múltiplos P/E'],
  },
  commodities: {
    sector: 'Materias primas',
    summary:
      'Precios clave que determinan el flujo de dólares comerciales que ingresan al país por exportaciones de granos, subproductos y energía.',
    drivers: [
      'Impacto directo en la liquidación de divisas del Complejo Agroexportador argentino.',
      'Geopolítica energética internacional y balance de oferta/demanda global.',
      'Cobertura contra inflación global y variaciones de reservas monetarias.',
    ],
    risks: ['Clima global', 'Políticas de aranceles de importación de China y EE.UU.'],
  },
} as const satisfies Record<string, SectorContext>;

const TICKERS: Readonly<Record<'banks' | 'energy' | 'consumer' | 'materials' | 'tech', readonly string[]>> = {
  banks: ['GGAL', 'BMA', 'BBAR', 'SUPV', 'BHIP', 'BPAT', 'VALO'],
  energy: ['YPF', 'YPFD', 'VIST', 'PAMP', 'PAM', 'CEPU', 'TGS', 'TGSU2', 'TGNO4', 'TRAN', 'EDN', 'DGCU2', 'CGPA2', 'METR', 'CECO2', 'CAPX', 'ECOG', 'GBAN'],
  consumer: ['AGRO', 'HAVA', 'MOLI', 'MOLA', 'LEDE', 'MORI', 'SAMI', 'SEMI', 'CADO', 'PATA', 'CRES', 'CRESY', 'INVJ'],
  materials: ['TXAR', 'ALUA', 'LOMA', 'HARG', 'FERR', 'CELU', 'TX'],
  tech: ['MELI', 'GLOB', 'AAPL', 'MSFT', 'NVDA', 'AMZN', 'GOOGL', 'META', 'AMD', 'QQQ'],
};

export const getSectorContext = (ticker: string, category: MarketCategory): SectorContext | null => {
  if (category === 'commodities') return CONTEXTS.commodities;
  const symbol = ticker.split(' ')[0].toUpperCase();
  if (category === 'bonos-usd') return symbol.startsWith('BP') ? null : CONTEXTS.sovereign;
  for (const key of ['banks', 'energy', 'consumer', 'materials', 'tech'] as const) {
    if (TICKERS[key].includes(symbol)) return CONTEXTS[key];
  }
  return null;
};
