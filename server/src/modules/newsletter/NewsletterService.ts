import {
  NewsletterRepository,
  SubscriberInput,
  SubscriberRecord,
  NewsletterFrequency,
} from '../../core/database/repositories/NewsletterRepository';
import { loadClosingReport } from './closingReport';
import { renderEmail } from './emailTemplate';

export interface NewsletterPreview {
  readonly version: 2;
  readonly subject: string;
  readonly html: string;
}

export interface NewsletterTopic {
  readonly id: string;
  readonly category: 'local' | 'international';
  readonly name: string;
  readonly description: string;
  readonly badge: string;
}

export const NEWSLETTER_TOPICS: readonly NewsletterTopic[] = [
  // 🇦🇷 Mercado Local & Soberano
  {
    id: 'dolar_brecha',
    category: 'local',
    name: 'Dólar & Brecha Cambiaria',
    description: 'Cotizaciones en vivo, brecha CCL/Oficial, futuros Rofex y volumen',
    badge: 'Dólar & Brecha',
  },
  {
    id: 'macro_inflacion',
    category: 'local',
    name: 'Inflación & Tasas BCRA',
    description: 'IPC INDEC, tasas de plazos fijos de 32 bancos, LEFI y rendimientos reales',
    badge: 'Inflación & Tasas BCRA',
  },
  {
    id: 'bonos_lecaps',
    category: 'local',
    name: 'Curva Lecaps & Bonos',
    description: 'TIRs de AL30/GD30, paridades, curva de Lecaps y licitaciones del Tesoro',
    badge: 'Curva Lecaps & Bonos',
  },
  {
    id: 'acciones_merval',
    category: 'local',
    name: 'Renta Variable & Merval',
    description: 'Panel Líder BYMA, ADRs argentinos en Wall Street y balances corporativos',
    badge: 'Renta Variable & Merval',
  },
  {
    id: 'rigi_energia',
    category: 'local',
    name: 'RIGI, Minería & Energía',
    description: 'Grandes inversiones en Vaca Muerta, GNL, Cobre y Litio en el marco RIGI',
    badge: 'RIGI, Minería & Energía',
  },
  {
    id: 'balance_bcra',
    category: 'local',
    name: 'Balance BCRA & Reservas',
    description: 'Compras netas en el MULC, reservas brutas y evolución de la base monetaria',
    badge: 'Balance BCRA & Reservas',
  },

  // 🌎 Mercado Internacional & Geopolítica
  {
    id: 'fed_tasas_usa',
    category: 'international',
    name: 'Reserva Federal & Tasas EE.UU.',
    description: 'Decisiones de la Fed, Treasuries a 10 años y política monetaria de EE.UU.',
    badge: 'Reserva Federal & Tasas EE.UU.',
  },
  {
    id: 'commodities_agro_oil',
    category: 'international',
    name: 'Commodities (Agro & Petróleo)',
    description: 'Precios de Soja en Chicago, Maíz, Petróleo Brent/WTI y Gas Natural',
    badge: 'Commodities (Agro & Petróleo)',
  },
  {
    id: 'wall_street_global',
    category: 'international',
    name: 'Wall Street & Mercados Globales',
    description: 'S&P 500, Nasdaq, VIX y desempeño de Mercados Emergentes',
    badge: 'Wall Street & Mercados Globales',
  },
  {
    id: 'fmi_deuda_externa',
    category: 'international',
    name: 'FMI & Deuda Soberana',
    description: 'Revisiones de metas del Fondo Monetario, vencimientos y Club de París',
    badge: 'FMI & Deuda Soberana',
  },
] as const;

export class NewsletterService {
  private static readonly EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

  /**
   * Valida y procesa la suscripción al newsletter
   */
  static async subscribe(data: {
    readonly email: string;
    readonly frequency?: NewsletterFrequency;
    readonly includeBreakingAlerts?: boolean;
    readonly topics?: readonly string[];
    readonly source?: string;
  }): Promise<{
    readonly success: boolean;
    readonly message: string;
    readonly subscriber?: SubscriberRecord;
  }> {
    const rawEmail = (data.email || '').trim().toLowerCase();

    if (!rawEmail || !this.EMAIL_REGEX.test(rawEmail)) {
      return {
        success: false,
        message: 'Por favor, ingresa una dirección de correo electrónico válida.',
      };
    }

    const frequency: NewsletterFrequency = ['daily', 'weekly', 'monthly'].includes(
      data.frequency || ''
    )
      ? (data.frequency as NewsletterFrequency)
      : 'daily';

    const includeBreakingAlerts = data.includeBreakingAlerts ?? true;

    // Si no seleccionó tópicos, por defecto suscribir a todos
    const validTopicIds = NEWSLETTER_TOPICS.map((t) => t.id);
    const selectedTopics =
      Array.isArray(data.topics) && data.topics.length > 0
        ? data.topics.filter((t) => validTopicIds.includes(t))
        : validTopicIds;

    const input: SubscriberInput = {
      email: rawEmail,
      frequency,
      includeBreakingAlerts,
      topics: selectedTopics,
      source: data.source || 'web_portal',
    };

    const record = await NewsletterRepository.subscribe(input);

    if (!record) {
      console.error('[NewsletterService] No se guardó la suscripción: revisá DATABASE_URL y la conexión con Neon.');
      return {
        success: false,
        message: 'No pudimos guardar tu suscripción. Probá de nuevo más tarde.',
      };
    }

    return {
      success: true,
      message: '¡Suscripción confirmada! Recibirás el Briefing Financiero según tus preferencias.',
      subscriber: record,
    };
  }

  /**
   * Procesa la desuscripción
   */
  static async unsubscribe(email: string): Promise<{ success: boolean; message: string }> {
    const rawEmail = (email || '').trim().toLowerCase();
    if (!rawEmail || !this.EMAIL_REGEX.test(rawEmail)) {
      return { success: false, message: 'Dirección de correo inválida.' };
    }

    const result = await NewsletterRepository.unsubscribe(rawEmail);
    return {
      success: result,
      message: result
        ? 'Te has desuscrito correctamente del newsletter.'
        : 'No se pudo procesar la desuscripción o el correo no estaba registrado.',
    };
  }

  /**
   * Estadísticas de suscriptores y catálogo de temas
   */
  static async getStats() {
    const activeSubscribers = await NewsletterRepository.getActiveSubscribersCount();

    return {
      activeSubscribers,
      availableFrequencies: [
        { id: 'daily', name: 'Diario al Cierre', schedule: 'Lunes a Viernes 17:30 hs' },
        { id: 'weekly', name: 'Semanal', schedule: 'Fines de semana' },
        { id: 'monthly', name: 'Cierre Mensual', schedule: 'Último día hábil del mes' },
      ],
      topics: NEWSLETTER_TOPICS,
    };
  }

  /** El informe de hoy, igual al que reciben los suscriptores pero sin enlace de baja. */
  static async getPreview(): Promise<NewsletterPreview | null> {
    const report = await loadClosingReport();
    return report && { version: 2, subject: report.subject, html: renderEmail(report, null) };
  }
}
