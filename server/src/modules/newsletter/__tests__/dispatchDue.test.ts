import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../core/database/repositories/NewsletterRepository', () => ({
  NewsletterRepository: { getPendingSubscribers: vi.fn(), claimDelivery: vi.fn(), finishDelivery: vi.fn() },
}));
vi.mock('../closingReport', async (original) => ({
  ...(await original<typeof import('../closingReport')>()),
  loadClosingReport: vi.fn(),
}));

import { NewsletterRepository } from '../../../core/database/repositories/NewsletterRepository';
import { ClosingReport, loadClosingReport } from '../closingReport';
import { EmailDispatcherService } from '../EmailDispatcherService';

const report: ClosingReport = {
  day: '2026-12-28', title: 'El cierre del mercado', subjectBase: 'Cierre del 28/12', headline: [], summary: [],
  sections: [
    { title: 'Dólar', columns: ['Venta'], source: 'x', rows: [{ label: 'Blue', cells: ['$ 1'], topic: 'dolar_brecha' }] },
    { title: 'Acciones', columns: ['Último'], source: 'x', rows: [{ label: 'GGAL', cells: ['$ 2'], topic: 'acciones_merval' }] },
  ],
  agenda: [], marketOpened: true, lastSession: null,
};
const pending = (...emails: string[]) => emails.map((email) => ({ email, topics: ['dolar_brecha'] }));
const monday = (hour: string) => new Date(`2026-12-28T${hour}:00-03:00`);

describe('Envío de ediciones', () => {
  const send = vi.fn(async (_url: string, _init: { body: string }) => new Response('{}', { status: 200 }));

  beforeEach(() => {
    vi.stubGlobal('fetch', send);
    vi.stubEnv('RESEND_API_KEY', 're_prueba');
    vi.stubEnv('NEWSLETTER_ADMIN_KEY', 'clave');
    vi.spyOn(console, 'log').mockImplementation(() => undefined);
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    vi.mocked(loadClosingReport).mockResolvedValue(report);
    vi.mocked(NewsletterRepository.claimDelivery).mockResolvedValue(true);
  });
  afterEach(() => {
    vi.clearAllMocks();
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it('respeta los temas y registra el resultado', async () => {
    vi.mocked(NewsletterRepository.getPendingSubscribers).mockResolvedValue(pending('a@x.com'));
    const [result] = await EmailDispatcherService.dispatchDue(monday('17:30'));
    expect(result).toMatchObject({ edition: 'daily:2026-12-28', sent: 1, failed: 0 });
    const { html } = JSON.parse(send.mock.calls[0][1].body);
    expect(html).toContain('Blue');
    expect(html).not.toContain('GGAL');
    expect(NewsletterRepository.finishDelivery).toHaveBeenCalledWith('daily:2026-12-28', 'a@x.com', true);
  });

  it('no envía si otro proceso ya tomó el envío', async () => {
    vi.mocked(NewsletterRepository.getPendingSubscribers).mockResolvedValue(pending('a@x.com'));
    vi.mocked(NewsletterRepository.claimDelivery).mockResolvedValue(false);
    await EmailDispatcherService.dispatchDue(monday('17:31'));
    expect(send).not.toHaveBeenCalled();
  });

  it('un rechazo queda registrado como fallido y sigue con el resto', async () => {
    vi.mocked(NewsletterRepository.getPendingSubscribers).mockResolvedValue(pending('a@x.com', 'b@x.com'));
    send.mockResolvedValueOnce(new Response('no', { status: 403 }));
    const [result] = await EmailDispatcherService.dispatchDue(monday('17:32'));
    expect(result).toMatchObject({ sent: 1, failed: 1 });
    expect(NewsletterRepository.finishDelivery).toHaveBeenCalledWith('daily:2026-12-28', 'a@x.com', false);
  });

  it('fuera de horario no consulta nada', async () => {
    await EmailDispatcherService.dispatchDue(monday('12:00'));
    expect(NewsletterRepository.getPendingSubscribers).not.toHaveBeenCalled();
  });

  it('si la bolsa no operó no envía la diaria, y espera antes de reintentar', async () => {
    vi.mocked(NewsletterRepository.getPendingSubscribers).mockResolvedValue(pending('a@x.com'));
    vi.mocked(loadClosingReport).mockResolvedValue({ ...report, marketOpened: false });
    expect((await EmailDispatcherService.dispatchDue(monday('18:00')))[0].skipped).toContain('no operó');
    expect(await EmailDispatcherService.dispatchDue(monday('18:01'))).toEqual([]);
    expect(send).not.toHaveBeenCalled();
  });
});
