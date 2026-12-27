import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../core/database/repositories/NewsletterRepository', () => ({
  NewsletterRepository: { subscribe: vi.fn(), getActiveSubscribersCount: vi.fn() },
}));

import { NewsletterRepository } from '../../../core/database/repositories/NewsletterRepository';
import { NewsletterService } from '../NewsletterService';

describe('Suscripción al correo', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
  });

  it('avisa si no se pudo guardar', async () => {
    vi.mocked(NewsletterRepository.subscribe).mockResolvedValue(null);
    const result = await NewsletterService.subscribe({ email: 'ana@ejemplo.com' });
    expect(result.success).toBe(false);
    expect(result.subscriber).toBeUndefined();
  });

  it('confirma solo cuando la base devuelve el registro', async () => {
    const saved = {
      id: 7, email: 'ana@ejemplo.com', frequency: 'daily' as const, includeBreakingAlerts: true,
      topics: [], status: 'active' as const, createdAt: '2026-12-27T00:00:00.000Z',
    };
    vi.mocked(NewsletterRepository.subscribe).mockResolvedValue(saved);
    expect(await NewsletterService.subscribe({ email: 'ana@ejemplo.com' })).toMatchObject({ success: true, subscriber: saved });
  });

  it('no inventa una cantidad de suscriptores', async () => {
    vi.mocked(NewsletterRepository.getActiveSubscribersCount).mockResolvedValue(null);
    expect((await NewsletterService.getStats()).activeSubscribers).toBeNull();
  });
});
