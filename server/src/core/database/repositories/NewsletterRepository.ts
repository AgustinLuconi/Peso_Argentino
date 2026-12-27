import { DatabaseConnection } from '../DatabaseConnection';

export type NewsletterFrequency = 'daily' | 'weekly' | 'monthly';

export interface SubscriberInput {
  readonly email: string;
  readonly frequency: NewsletterFrequency;
  readonly includeBreakingAlerts: boolean;
  readonly topics: readonly string[];
  readonly source?: string;
}

export interface SubscriberRecord {
  readonly id: number;
  readonly email: string;
  readonly frequency: NewsletterFrequency;
  readonly includeBreakingAlerts: boolean;
  readonly topics: readonly string[];
  readonly status: 'active' | 'unsubscribed';
  readonly createdAt: string;
}

interface RawSubscriberRow {
  readonly id: number;
  readonly email: string;
  readonly frequency: NewsletterFrequency;
  readonly includeBreakingAlerts: boolean;
  readonly topicsJson: string;
  readonly status: 'active' | 'unsubscribed';
  readonly createdAt: string;
}

export class NewsletterRepository {
  /**
   * Registra o actualiza la suscripción de un usuario en Neon PostgreSQL
   */
  static async subscribe(input: SubscriberInput): Promise<SubscriberRecord | null> {
    if (!DatabaseConnection.isConfigured()) {
      return null;
    }

    const topicsJson = JSON.stringify(input.topics);
    const source = input.source || 'web_portal';

    const row = await DatabaseConnection.queryOne<RawSubscriberRow>(
      `INSERT INTO newsletter_subscribers (
        email, frequency, include_breaking_alerts, topics_json, status, source, updated_at
      ) VALUES ($1, $2, $3, $4, 'active', $5, NOW())
      ON CONFLICT (email) DO UPDATE SET
        frequency = EXCLUDED.frequency,
        include_breaking_alerts = EXCLUDED.include_breaking_alerts,
        topics_json = EXCLUDED.topics_json,
        status = 'active',
        updated_at = NOW()
      RETURNING 
        id,
        email,
        frequency,
        include_breaking_alerts as "includeBreakingAlerts",
        topics_json as "topicsJson",
        status,
        created_at as "createdAt"`,
      [input.email.toLowerCase().trim(), input.frequency, input.includeBreakingAlerts, topicsJson, source]
    );

    if (!row) return null;

    let parsedTopics: readonly string[] = [];
    try {
      parsedTopics = JSON.parse(row.topicsJson);
    } catch {
      parsedTopics = input.topics;
    }

    return {
      id: row.id,
      email: row.email,
      frequency: row.frequency,
      includeBreakingAlerts: row.includeBreakingAlerts,
      topics: parsedTopics,
      status: row.status,
      createdAt: row.createdAt,
    };
  }

  /**
   * Desuscribe a un usuario marcando status = 'unsubscribed'
   */
  static async unsubscribe(email: string): Promise<boolean> {
    if (!DatabaseConnection.isConfigured()) {
      return false;
    }

    try {
      await DatabaseConnection.execute(
        `UPDATE newsletter_subscribers 
         SET status = 'unsubscribed', updated_at = NOW() 
         WHERE email = $1`,
        [email.toLowerCase().trim()]
      );
      return true;
    } catch (err) {
      console.error('[NewsletterRepository] Error al desuscribir:', err);
      return false;
    }
  }

  /**
   * Obtiene la cantidad total de suscriptores activos, o `null` si no hay base de datos
   */
  static async getActiveSubscribersCount(): Promise<number | null> {
    if (!DatabaseConnection.isConfigured()) {
      return null;
    }

    const row = await DatabaseConnection.queryOne<{ total: string | number }>(
      `SELECT COUNT(*)::int as total FROM newsletter_subscribers WHERE status = 'active'`
    );

    if (!row) return 0;
    const count = typeof row.total === 'number' ? row.total : Number(row.total) || 0;
    return count;
  }

  /**
   * Suscriptores que todavía no recibieron una edición.
   * Un envío fallido se vuelve a intentar hasta tres veces, con diez minutos entre medio.
   */
  static async getPendingSubscribers(
    edition: string,
    frequency: NewsletterFrequency
  ): Promise<readonly { readonly email: string; readonly topics: readonly string[] }[]> {
    if (!DatabaseConnection.isConfigured()) return [];
    const rows = await DatabaseConnection.query<{ email: string; topicsJson: string }>(
      `SELECT s.email, s.topics_json as "topicsJson"
       FROM newsletter_subscribers s
       LEFT JOIN newsletter_deliveries d ON d.email = s.email AND d.edition = $1
       WHERE s.status = 'active' AND s.frequency = $2
         AND (d.email IS NULL
           OR (d.status = 'failed' AND d.attempts < 3 AND d.updated_at < NOW() - INTERVAL '10 minutes'))
       ORDER BY s.id`,
      [edition, frequency]
    );
    return rows.map((r) => {
      try {
        const topics: unknown = JSON.parse(r.topicsJson);
        return { email: r.email, topics: Array.isArray(topics) ? topics.map(String) : [] };
      } catch {
        return { email: r.email, topics: [] };
      }
    });
  }

  /** Reserva un envío. `false` si otro proceso ya lo tomó: así nadie recibe dos veces la misma edición. */
  static async claimDelivery(edition: string, email: string): Promise<boolean> {
    const row = await DatabaseConnection.queryOne<{ email: string }>(
      `INSERT INTO newsletter_deliveries (edition, email, status, attempts)
       VALUES ($1, $2, 'sending', 1)
       ON CONFLICT (edition, email) DO UPDATE
         SET status = 'sending', attempts = newsletter_deliveries.attempts + 1, updated_at = NOW()
         WHERE newsletter_deliveries.status = 'failed' AND newsletter_deliveries.attempts < 3
       RETURNING email`,
      [edition, email]
    );
    return row !== null;
  }

  static async finishDelivery(edition: string, email: string, isSent: boolean): Promise<void> {
    await DatabaseConnection.execute(
      `UPDATE newsletter_deliveries SET status = $3, updated_at = NOW() WHERE edition = $1 AND email = $2`,
      [edition, email, isSent ? 'sent' : 'failed']
    );
  }
}
