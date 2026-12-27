import { createUnsubscribeToken } from '../../core/middleware/AdminAuth';
import { NewsletterRepository } from '../../core/database/repositories/NewsletterRepository';
import { ClosingReport, forTopics, loadClosingReport, subjectOf } from './closingReport';
import { dueEditions, Edition } from './editions';
import { renderEmail } from './emailTemplate';

export interface DispatchResult {
  readonly success: boolean;
  readonly message: string;
  /** `not_configured`: falta RESEND_API_KEY y no se envió nada. */
  readonly status: 'sent' | 'not_configured' | 'error';
  readonly recipient: string;
}

export interface EditionDispatchReport {
  readonly edition: string;
  readonly pending: number;
  readonly sent: number;
  readonly failed: number;
  /** Por qué no se envió, si no salió. */
  readonly skipped?: string;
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

/** Si no se pudo enviar, se espera antes de volver a armar el informe. */
const RETRY_MS = 10 * 60 * 1000;
/** Resend limita los pedidos por segundo. */
const SPACING_MS = 600;
const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export class EmailDispatcherService {
  private static isRunning = false;
  private static readonly retryAt = new Map<string, number>();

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
          subject: subjectOf(report),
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

  /** Envía las ediciones que ya deberían haber salido, a quienes todavía no las recibieron. */
  static async dispatchDue(now: Date = new Date()): Promise<readonly EditionDispatchReport[]> {
    if (this.isRunning) return [];
    this.isRunning = true;
    try {
      const reports: EditionDispatchReport[] = [];
      for (const edition of dueEditions(now)) {
        if ((this.retryAt.get(edition.key) ?? 0) > now.getTime()) continue;
        const pending = await NewsletterRepository.getPendingSubscribers(edition.key, edition.kind);
        if (pending.length === 0) continue;
        const report = await this.dispatchEdition(edition, pending);
        if (report.skipped) this.retryAt.set(edition.key, now.getTime() + RETRY_MS);
        console.log('[EmailDispatcher]', JSON.stringify(report));
        reports.push(report);
      }
      return reports;
    } finally {
      this.isRunning = false;
    }
  }

  private static async dispatchEdition(
    edition: Edition,
    pending: readonly { readonly email: string; readonly topics: readonly string[] }[]
  ): Promise<EditionDispatchReport> {
    const skip = (skipped: string) => ({ edition: edition.key, pending: pending.length, sent: 0, failed: 0, skipped });
    if (!process.env.RESEND_API_KEY) return skip('Falta configurar RESEND_API_KEY.');
    if (!unsubscribeUrlFor(pending[0].email)) return skip('Falta NEWSLETTER_ADMIN_KEY: el correo saldría sin enlace de baja.');

    const report = await loadClosingReport(edition);
    if (!report) return skip(NO_DATA);
    if (edition.kind === 'daily' && report.marketOpened === false) return skip('Hoy no operó la bolsa.');

    let sent = 0;
    let failed = 0;
    for (const { email, topics } of pending) {
      if (!(await NewsletterRepository.claimDelivery(edition.key, email))) continue;
      const { success } = await this.send(email, forTopics(report, topics));
      await NewsletterRepository.finishDelivery(edition.key, email, success);
      if (success) sent++;
      else failed++;
      await sleep(SPACING_MS);
    }
    return { edition: edition.key, pending: pending.length, sent, failed };
  }
}
