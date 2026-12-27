import { describe, expect, it } from 'vitest';
import type { YahooQuote } from '../../../core/http/YahooFinanceAdapter';
import { buildIndices } from '../MarketsService';
import { lastSessionOf, MERVAL_SYMBOL, withoutRepeats } from '../merval';

const now = new Date('2026-12-27T18:45:00Z');
const row = (date: string, close: number) => ({ date, close, high: close, low: close });
const quote = (over: Partial<YahooQuote>): YahooQuote => ({
  price: 95_298.62, previousClose: 95_298.6015625, currency: '', asOf: '2026-12-27T18:45:28.000Z',
  rows: [row('2026-12-23', 95_132.3984375), row('2026-12-24', 95_298.6015625), row('2026-12-27', 95_298.6171875)],
  ...over,
});

describe('MSCI Merval', () => {
  it('ignora la repetición del domingo y conserva la variación de la última rueda', () => {
    const q = withoutRepeats(quote({}));
    expect(q.asOf).toBe('2026-12-24T20:00:00.000Z');
    expect(q.previousClose).toBe(95_132.3984375);
    expect(buildIndices(new Map([[MERVAL_SYMBOL, quote({})]]), now)[0]).toMatchObject({ name: 'MSCI Merval', value: 95_298.62, variation24h: 0.17 });
  });

  it('no toca un día con rueda', () => {
    const open = quote({ price: 96_000, asOf: '2026-12-28T15:00:00.000Z', previousClose: 95_298.6, rows: [row('2026-12-24', 95_298.6), row('2026-12-28', 96_000)] });
    expect(withoutRepeats(open)).toEqual(open);
  });

  it('no muestra un índice que dejó de actualizarse', () => {
    const frozen = quote({ asOf: '2026-10-16T20:24:03.000Z', rows: [row('2026-10-16', 95_298)] });
    expect(buildIndices(new Map([[MERVAL_SYMBOL, frozen]]), now)[0].value).toBeNull();
  });
});

describe('Última rueda', () => {
  it('toma la operación más reciente', () => {
    expect(lastSessionOf([quote({ asOf: '2026-12-23T20:00:00.000Z' }), quote({ asOf: '2026-12-24T18:14:01.000Z' })], now)).toBe('2026-12-24');
  });

  it('dice que no sabe si la fuente está congelada o no responde: el correo sale igual', () => {
    expect(lastSessionOf([quote({ asOf: '2026-10-16T20:24:03.000Z' }), undefined], now)).toBeNull();
  });
});
