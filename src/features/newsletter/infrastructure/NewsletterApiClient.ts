import { API_CONFIG } from '@core/config/api.config';
import {
  NewsletterFrequency,
  SubscribeRequest,
  SubscribeResponse,
  NewsletterPreview,
} from '../domain/NewsletterTypes';

export class NewsletterApiClient {
  private static readonly BASE_URL = API_CONFIG.getEndpoint('/api/v1/newsletter');

  /**
   * Suscribe a un usuario al newsletter
   */
  static async subscribe(request: SubscribeRequest): Promise<SubscribeResponse> {
    try {
      const res = await fetch(`${this.BASE_URL}/subscribe`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(request),
      });

      if (!res.ok) {
        const errJson = await res.json().catch(() => ({}));
        return {
          success: false,
          message: errJson.message || 'Error al procesar la suscripción. Intenta nuevamente.',
        };
      }

      return (await res.json()) as SubscribeResponse;
    } catch {
      return {
        success: false,
        message: 'No se pudo conectar con el servidor. Verifica tu conexión a internet.',
      };
    }
  }

  /** Dirección del correo de muestra o de su descarga, con las opciones elegidas. */
  static previewUrl(path: 'sample-preview' | 'download-html', frequency: NewsletterFrequency, topics: readonly string[]): string {
    return `${this.BASE_URL}/${path}?${new URLSearchParams({ frequency, topics: topics.join(',') })}`;
  }

  /** El correo con los datos de ahora. `null` si el servidor no tiene datos reales para armarlo. */
  static async getPreview(frequency: NewsletterFrequency, topics: readonly string[]): Promise<NewsletterPreview | null> {
    try {
      const res = await fetch(this.previewUrl('sample-preview', frequency, topics), { signal: AbortSignal.timeout(90_000) });
      if (!res.ok) return null;
      const { data }: { data?: NewsletterPreview } = await res.json();
      // La versión anterior del servidor devolvía cifras fijas: no se aceptan
      return data?.version === 2 ? data : null;
    } catch {
      return null;
    }
  }
}
