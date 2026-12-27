import { describe, expect, it } from 'vitest';
import { buildEdition, dueEditions, lastWeekdayOfMonth } from '../editions';
import { valueAt } from '../periodChanges';

/** Hora argentina. */
const at = (local: string) => new Date(`${local}:00-03:00`);
const keys = (local: string) => dueEditions(at(local)).map((e) => e.key);

describe('Cuándo sale cada edición', () => {
  it('la diaria sale desde las 17:30, y más tarde si el servidor dormía', () => {
    expect(keys('2026-12-28T17:29')).toEqual([]);
    expect(keys('2026-12-28T17:30')).toEqual(['daily:2026-12-28']);
    expect(keys('2026-12-28T22:10')).toEqual(['daily:2026-12-28']);
    expect(keys('2026-12-28T23:05')).toEqual([]);
  });

  it('la semanal sale el sábado a las 10 y se recupera el domingo con la misma clave', () => {
    expect(keys('2026-12-26T09:59')).toEqual([]);
    expect(keys('2026-12-26T10:00')).toEqual(['weekly:2026-12-26']);
    expect(keys('2026-12-27T12:00')).toEqual(['weekly:2026-12-26']);
  });

  it('la mensual sale el último día hábil', () => {
    expect(lastWeekdayOfMonth('2026-12-05')).toBe('2026-12-31');
    expect(lastWeekdayOfMonth('2027-01-05')).toBe('2027-01-29');
    expect(lastWeekdayOfMonth('2027-02-05')).toBe('2027-02-26');
    expect(keys('2026-12-31T17:30')).toEqual(['daily:2026-12-31', 'monthly:2026-12-31']);
    expect(keys('2027-01-31T09:00')).toEqual(['weekly:2027-01-30', 'monthly:2027-01-29']);
    expect(keys('2027-01-28T18:00')).toEqual(['daily:2027-01-28']);
  });

  it('mide desde hace siete días o desde el cierre del mes anterior', () => {
    expect(buildEdition('weekly', '2027-01-02').since).toBe('2026-12-26');
    expect(buildEdition('monthly', '2027-01-29').since).toBe('2026-12-31');
    expect(buildEdition('daily', '2027-01-29').since).toBeNull();
  });
});

describe('Valor al inicio del período', () => {
  const rows = [{ date: '2026-12-10', value: 1 }, { date: '2026-12-18', value: 2 }, { date: '2026-12-22', value: 3 }];

  it('toma el último dato hasta esa fecha', () => {
    expect(valueAt(rows, '2026-12-19')).toBe(2);
  });

  it('no usa un dato demasiado viejo', () => {
    expect(valueAt(rows, '2027-01-10')).toBeNull();
    expect(valueAt(null, '2026-12-19')).toBeNull();
  });
});
