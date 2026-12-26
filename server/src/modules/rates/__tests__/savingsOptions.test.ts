import { describe, expect, it } from 'vitest';
import { bankName, buildFunds, parseAccounts, parseBanks } from '../savingsOptions';

const NOW = new Date('2026-12-26T15:00:00Z');

describe('Cuentas remuneradas', () => {
  const row = { fondo: 'UALA', tna: 0.19, tea: 0.2092, tope: 1000000, fecha: '2026-12-25', condicionesCorto: '' };

  it('pasa la tasa a porcentaje y conserva el tope', () => {
    expect(parseAccounts([row], NOW)[0]).toMatchObject({ name: 'Ualá', tna: 19, limit: 1000000, minimum: null, note: null });
  });

  it('reconoce los tramos por monto', () => {
    const tier = { ...row, fondo: 'BICA CUENTA POSITIVA 3', condicionesCorto: 'de $750.001 hasta $2.250.000', tope: 2250000 };
    expect(parseAccounts([tier], NOW)[0]).toMatchObject({ minimum: 750001, limit: 2250000 });
  });

  it('descarta tasas en cero y datos sin actualizar', () => {
    expect(parseAccounts([{ ...row, tna: 0 }, { ...row, fecha: '2026-11-27' }], NOW)).toEqual([]);
  });

  it('nombra los frascos con su plazo', () => {
    const names = parseAccounts([{ ...row, fondo: 'NARANJA X FRASCOS 7-13' }, { ...row, fondo: 'NARANJA X FRASCOS 28' }], NOW);
    expect(names.map((n) => n.name)).toEqual(['Naranja X, frasco de 7 a 13 días', 'Naranja X, frasco de 28 días']);
  });
});

describe('Fondos de billeteras', () => {
  const at = (fecha: string, vcp: number) => [{ fondo: 'Mercado Fondo - Clase A', fecha, vcp }];

  it('calcula la tasa con los dos últimos valores', () => {
    const [fund] = buildFunds(at('2026-12-22', 26962.955), at('2026-12-21', 26948.497), NOW);
    expect(fund).toMatchObject({ name: 'Mercado Pago', kind: 'fund', tna: 19.58 });
  });

  it('un fin de semana cuenta como tres días', () => {
    expect(buildFunds(at('2026-12-21', 1003), at('2026-12-18', 1000), NOW)[0].tna).toBe(36.5);
  });

  it('no calcula con un solo valor ni con valores viejos', () => {
    expect(buildFunds(at('2026-12-22', 100), at('2026-12-22', 100), NOW)).toEqual([]);
    expect(buildFunds(at('2026-10-02', 101), at('2026-10-01', 100), NOW)).toEqual([]);
  });
});

describe('Plazos fijos', () => {
  it('usa la tasa para clientes y avisa si no hay otra', () => {
    expect(parseBanks([{ entidad: 'X', tnaClientes: 0.2025, tnaNoClientes: 0 }])).toEqual([
      { entidad: 'X', tnaClientes: 20.25, tnaNoClientes: 0 },
    ]);
    expect(parseBanks({})).toEqual([]);
  });

  it('acorta los nombres legales', () => {
    expect(bankName('BANCO DE LA NACION ARGENTINA')).toBe('Banco Nación');
    expect(bankName('BANCO COMAFI SOCIEDAD ANONIMA')).toBe('Banco Comafi');
    expect(bankName('BANCO DEL SOL S.A.')).toBe('Banco del Sol');
    expect(bankName('Brubank')).toBe('Brubank');
  });
});
