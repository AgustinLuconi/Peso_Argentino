import { describe, expect, it } from 'vitest';
import { groupVotes, parseDeputies, parseSenate, readable } from '../votes';

const senate = (over: object) => ({
  fecha: '2026-12-18T01:32:57.000Z', titulo: '', proyecto: '', resultado: 'afirmativa', afirmativos: 45, negativos: 27, abstenciones: 0, ...over,
});
const deputies = (over: object) => ({
  fecha: '2026-02-12T22:27:00.000Z', titulo: '', resultado: 'afirmativo', votosAfirmativos: 149, votosNegativos: 100, abstenciones: 0, ...over,
});

describe('Votaciones del Senado', () => {
  it('junta los artículos y muestra la votación en general, con el día argentino', () => {
    const votes = groupVotes(
      parseSenate([
        senate({ titulo: 'O.D. 577/2026, Art. 58 a Art. 64', proyecto: 'PRESUPUESTO 2027', fecha: '2026-12-18T01:40:00.000Z', afirmativos: 44 }),
        senate({ titulo: 'O.D. 577/2026, En General', proyecto: 'PRESUPUESTO 2027', afirmativos: 46 }),
      ])
    );
    expect(votes).toHaveLength(1);
    expect(votes[0]).toMatchObject({ bill: 'Presupuesto 2027', day: '2026-12-17', yes: 46, otherVotes: 1, isEconomic: true });
  });

  it('no confunde "Presupuesto General" con una votación en general', () => {
    const titulo = 'Presupuesto General de la Administración Nacional para el ejercicio fiscal del año 2027.';
    const [vote] = groupVotes(
      parseSenate([
        senate({ titulo: `${titulo} Artículo 67`, proyecto: 'PRESUPUESTO 2027', fecha: '2026-12-18T00:00:00.000Z', afirmativos: 30 }),
        senate({ titulo: `${titulo} En General`, proyecto: 'PRESUPUESTO 2027', afirmativos: 44 }),
      ])
    );
    expect(vote.yes).toBe(44);
  });

  it('descarta honores y paquetes sin nombre, y quita el número de orden del día', () => {
    const names = ['OD 136; 139 Y 275/26', 'OD DE ACUERDOS', 'ACUERDOS', 'HÉROES NACIONALES', 'OD 366/26 - MER. CARBONO'];
    expect(parseSenate(names.map((proyecto) => senate({ proyecto }))).map((v) => v.bill)).toEqual(['Mercado de carbono']);
  });

  it('toma el nombre del título si falta el proyecto', () => {
    const [vote] = parseSenate([senate({ titulo: 'Modernización Laboral. En General. PE-159/25-PL, O.D. 699/2025' })]);
    expect(vote.bill).toBe('Modernización Laboral');
  });

  it('no muestra un proyecto si solo hay votaciones de artículos', () => {
    expect(groupVotes(parseSenate([senate({ titulo: 'O.D. 1, Art. 5', proyecto: 'ALGO' })]))).toEqual([]);
  });

  it('descarta mociones y registros sin votos o sin resultado', () => {
    expect(
      parseSenate([
        senate({ proyecto: 'MOCION DE ORDEN - VUELTA A COMISION OD 701/25', titulo: 'Moción de orden' }),
        senate({ proyecto: 'PRESUPUESTO', afirmativos: undefined }),
        senate({ proyecto: 'PRESUPUESTO', resultado: '' }),
        null,
      ])
    ).toEqual([]);
    expect(parseSenate({ error: true })).toEqual([]);
  });
});

describe('Votaciones de Diputados', () => {
  it('separa el nombre del trámite', () => {
    const votes = groupVotes(
      parseDeputies([
        deputies({ titulo: 'O.D. 4 - RÉGIMEN PENAL JUVENIL. ESTABLECIMIENTO. DICT. DE MAY. VOT. EN GRAL.' }),
        deputies({ titulo: 'O.D. 4 - RÉGIMEN PENAL JUVENIL. ESTABLECIMIENTO. DICT. DE MAY. CAPÍTULO XI.', fecha: '2026-02-12T23:09:00.000Z', votosAfirmativos: 135 }),
      ])
    );
    expect(votes).toHaveLength(1);
    expect(votes[0]).toMatchObject({ bill: 'Régimen penal juvenil. Establecimiento', yes: 149, no: 100, otherVotes: 1, approved: true, isEconomic: false });
  });

  it('reconoce un rechazo', () => {
    expect(parseDeputies([deputies({ titulo: 'O.D. 5 - LEY DE ALGO. VOT. EN GRAL. Y PART.', resultado: 'negativo' })])[0].approved).toBe(false);
  });
});

describe('Nombres legibles', () => {
  it('pasa de mayúsculas a texto normal y conserva siglas y nombres propios', () => {
    expect(readable('ACUERDO MERCOSUR - UNIÓN EUROPEA')).toBe('Acuerdo Mercosur - Unión Europea');
    expect(readable('SUPER RIGI')).toBe('Súper RIGI');
    expect(readable('CARTA ORGÁNICA DEL B.C.R.A., LEY 23.928 Y SUS MODIF.')).toBe('Carta orgánica del BCRA, ley 23.928 y sus modificatorias');
    expect(readable('LEY 24.467, PYMES. MODIF. DEL')).toBe('Ley 24.467, pymes. Modificación');
    expect(readable('ACUERDO E/ EL MERCOSUR Y LA REP. DE SINGAPUR')).toBe('Acuerdo entre el Mercosur y la República de Singapur');
    expect(readable('"LEY JOAQUÍN", SEGURIDAD')).toBe('"Ley Joaquín", seguridad');
    expect(readable('TRATADO DE BUDAPEST')).toBe('Tratado de Budapest');
  });
});
