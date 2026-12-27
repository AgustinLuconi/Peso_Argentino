export type NewsletterFrequency = 'daily' | 'weekly' | 'monthly';

export interface NewsletterTopic {
  readonly id: string;
  readonly category: 'local' | 'international';
  readonly name: string;
  readonly description: string;
  readonly badge: string;
}

export interface SubscribeRequest {
  readonly email: string;
  readonly frequency: NewsletterFrequency;
  readonly includeBreakingAlerts: boolean;
  readonly topics: readonly string[];
  readonly source?: string;
}

export interface SubscribeResponse {
  readonly success: boolean;
  readonly message: string;
  readonly subscriber?: {
    readonly id: number;
    readonly email: string;
    readonly frequency: NewsletterFrequency;
    readonly includeBreakingAlerts: boolean;
    readonly topics: readonly string[];
  };
}

/** El correo con los datos de ahora, tal como lo reciben los suscriptores. */
export interface NewsletterPreview {
  readonly version: 2;
  readonly subject: string;
  readonly html: string;
}

export const LOCAL_TOPICS: readonly NewsletterTopic[] = [
  {
    id: 'dolar_brecha',
    category: 'local',
    name: 'Dólar y brecha',
    description: 'Cotizaciones y diferencia entre el contado con liquidación y el mayorista',
    badge: 'Dólar y brecha',
  },
  {
    id: 'macro_inflacion',
    category: 'local',
    name: 'Inflación y tasas',
    description: 'Inflación mensual y en 12 meses, plazo fijo y tasa TAMAR',
    badge: 'Inflación y tasas',
  },
  {
    id: 'bonos_lecaps',
    category: 'local',
    name: 'Bonos y Lecaps',
    description: 'TIR de los bonos en dólares y tasa de las Lecaps',
    badge: 'Bonos y Lecaps',
  },
  {
    id: 'acciones_merval',
    category: 'local',
    name: 'Acciones argentinas',
    description: 'Merval y las acciones que más subieron y bajaron',
    badge: 'Acciones argentinas',
  },
  {
    id: 'rigi_energia',
    category: 'local',
    name: 'Energía y minería',
    description: 'YPF, Pampa, TGS, Vista y Barrick',
    badge: 'Energía y minería',
  },
  {
    id: 'balance_bcra',
    category: 'local',
    name: 'Reservas y base monetaria',
    description: 'Reservas del Banco Central y base monetaria',
    badge: 'Reservas y base monetaria',
  },
  {
    id: 'fmi_deuda_externa',
    category: 'local',
    name: 'Riesgo país y deuda',
    description: 'Riesgo país y próximos pagos de los bonos',
    badge: 'Riesgo país y deuda',
  },
];

export const INTERNATIONAL_TOPICS: readonly NewsletterTopic[] = [
  {
    id: 'fed_tasas_usa',
    category: 'international',
    name: 'Tasas de EE.UU.',
    description: 'Tasa del Tesoro de EE.UU. a 10 años',
    badge: 'Tasas de EE.UU.',
  },
  {
    id: 'commodities_agro_oil',
    category: 'international',
    name: 'Materias primas',
    description: 'Soja, maíz, petróleo Brent y oro',
    badge: 'Materias primas',
  },
  {
    id: 'wall_street_global',
    category: 'international',
    name: 'Wall Street y Bitcoin',
    description: 'S&P 500, Nasdaq 100 y Bitcoin',
    badge: 'Wall Street y Bitcoin',
  },
];

export const ALL_NEWSLETTER_TOPICS = [...LOCAL_TOPICS, ...INTERNATIONAL_TOPICS] as const;
