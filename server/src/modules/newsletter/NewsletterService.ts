import {
  NewsletterRepository,
  SubscriberInput,
  SubscriberRecord,
  NewsletterFrequency,
} from '../../core/database/repositories/NewsletterRepository';
import { localDay } from '../dolar/dollarHistory';
import { forTopics, loadClosingReport, subjectOf } from './closingReport';
import { buildEdition } from './editions';
import { isTopicId, TopicId } from './topics';
import { renderEmail } from './emailTemplate';

export interface NewsletterPreview {
  readonly version: 2;
  readonly subject: string;
  readonly html: string;
}

export interface NewsletterTopic {
  readonly id: TopicId;
  readonly category: 'local' | 'international';
  readonly name: string;
  readonly description: string;
  readonly badge: string;
}

/** Las descripciones tienen que coincidir con lo que trae el correo (ver `closingReport.ts`). */
export const NEWSLETTER_TOPICS: readonly NewsletterTopic[] = [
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
  {
    id: 'fmi_deuda_externa',
    category: 'local',
    name: 'Riesgo país y deuda',
    description: 'Riesgo país y próximos pagos de los bonos',
    badge: 'Riesgo país y deuda',
  },
];

const FREQUENCIES = ['daily', 'weekly', 'monthly'] as const satisfies readonly NewsletterFrequency[];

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

    const includeBreakingAlerts = data.includeBreakingAlerts ?? false;

    // Si no seleccionó tópicos, por defecto suscribir a todos
    const validTopicIds = NEWSLETTER_TOPICS.map((t) => t.id);
    const selectedTopics =
      Array.isArray(data.topics) && data.topics.length > 0
        ? data.topics.filter(isTopicId)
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
        { id: 'daily', name: 'Diario al Cierre', schedule: 'De lunes a viernes, 17:30' },
        { id: 'weekly', name: 'Semanal', schedule: 'Los sábados, 10:00' },
        { id: 'monthly', name: 'Cierre Mensual', schedule: 'El último día hábil del mes, 17:30' },
      ],
      topics: NEWSLETTER_TOPICS,
    };
  }

  /** El informe con los datos de ahora, igual al que reciben los suscriptores pero sin enlace de baja. */
  static async getPreview(
    frequency: NewsletterFrequency = 'daily',
    topics: readonly string[] = []
  ): Promise<NewsletterPreview | null> {
    const full = await loadClosingReport(buildEdition(frequency, localDay(new Date())));
    if (!full) return null;
    const report = forTopics(full, topics);
    return { version: 2, subject: subjectOf(report), html: renderEmail(report, null) };
  }

  /** Lee la frecuencia y los temas de una dirección web, descartando lo que no exista. */
  static parsePreviewQuery(query: { readonly frequency?: unknown; readonly topics?: unknown }) {
    const frequency = FREQUENCIES.find((f) => f === query.frequency) ?? 'daily';
    return { frequency, topics: String(query.topics ?? '').split(',').filter(isTopicId) };
  }
}
