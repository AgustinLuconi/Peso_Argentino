import { createUnsubscribeToken } from '../../core/middleware/AdminAuth';
import { NewsletterRepository } from '../../core/database/repositories/NewsletterRepository';
import { ClosingReport, loadClosingReport } from './closingReport';
import { renderEmail } from './emailTemplate';

export interface DispatchResult {
  readonly success: boolean;
  readonly message: string;
  /** `not_configured`: falta RESEND_API_KEY y no se envió nada. */
  readonly status: 'sent' | 'not_configured' | 'error';
  readonly recipient: string;
}

export interface BatchDispatchReport {
  readonly totalSubscribers: number;
  readonly sentCount: number;
  readonly failedCount: number;
  /** Por qué no se envió la edición, si no salió. */
  readonly skipped?: string;
  readonly timestamp: string;
}

const EMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const NO_DATA = 'No hay datos suficientes para armar el informe. No se envió nada.';

/** Dirección pública del servidor. En un correo, un enlace relativo no lleva a ningún lado. */
const publicUrl = () =>
  (process.env.PUBLIC_BACKEND_URL || process.env.RENDER_EXTERNAL_URL || `http://localhost:${process.env.PORT || 3001}`).replace(/\/$/, '');

export const unsubscribeUrlFor = (email: string): string | null => {
  const token = createUnsubscribeToken(email);
  return (
    token &&
    `${publicUrl()}/api/v1/newsletter/unsubscribe-direct?email=${encodeURIComponent(email)}&token=${encodeURIComponent(token)}`
  );
};

export class EmailDispatcherService {
  static async dispatchEmail(email: string): Promise<DispatchResult> {
    const recipient = (email || '').trim().toLowerCase();
    if (!EMAIL_REGEX.test(recipient)) {
      return { success: false, message: 'Dirección de correo electrónico inválida.', status: 'error', recipient };
    }
    const report = await loadClosingReport();
    if (!report) return { success: false, message: NO_DATA, status: 'error', recipient };
    return this.send(recipient, report);
  }

  private static async send(recipient: string, report: ClosingReport): Promise<DispatchResult> {
    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey) {
      return {
        success: false,
        message: 'Falta configurar RESEND_API_KEY en el servidor. No se envió nada.',
        status: 'not_configured',
        recipient,
      };
    }
    try {
      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          from: process.env.NEWSLETTER_FROM || 'Peso Argentino <onboarding@resend.dev>',
          to: recipient,
          subject: report.subject,
          html: renderEmail(report, unsubscribeUrlFor(recipient)),
        }),
      });
      if (response.ok) return { success: true, message: `Enviado a ${recipient}.`, status: 'sent', recipient };
      console.warn('[EmailDispatcher] Resend:', response.status, await response.text());
    } catch (error) {
      console.warn('[EmailDispatcher] Resend:', error instanceof Error ? error.message : error);
    }
    return { success: false, message: 'El servicio de correo rechazó el envío.', status: 'error', recipient };
  }

  /** Envía la edición diaria. Si faltan datos o la bolsa no operó, no envía nada. */
  static async dispatchDailyBatch(): Promise<BatchDispatchReport> {
    const timestamp = new Date().toISOString();
    const subscribers = await NewsletterRepository.getActiveSubscribers('daily');
    const skip = (skipped: string): BatchDispatchReport => {
      console.warn(`[EmailDispatcher] ${skipped}`);
      return { totalSubscribers: subscribers.length, sentCount: 0, failedCount: 0, skipped, timestamp };
    };
    if (subscribers.length === 0) return skip('No hay suscriptores activos.');

    const report = await loadClosingReport();
    if (!report) return skip(NO_DATA);
    if (report.marketOpened === false) return skip('Hoy no operó la bolsa. No se envió nada.');

    let sentCount = 0;
    for (const subscriber of subscribers) {
      if ((await this.send(subscriber.email, report)).success) sentCount++;
    }
    console.log(`[EmailDispatcher] ${sentCount} de ${subscribers.length} correos enviados.`);
    return { totalSubscribers: subscribers.length, sentCount, failedCount: subscribers.length - sentCount, timestamp };
  }
}
