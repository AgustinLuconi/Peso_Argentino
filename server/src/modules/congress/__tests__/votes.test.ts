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

  it('si la votación en general se repite, usa la última', () => {
    const base = { titulo: 'O.D. 577/2026', proyecto: 'PRESUPUESTO 2027', descripcion: 'OD 577/26 - EN GENERAL' };
    const [vote] = groupVotes(
      parseSenate([
        senate({ ...base, fecha: '2026-12-18T00:24:42.000Z', afirmativos: 44, negativos: 27 }),
        senate({ ...base, fecha: '2026-12-18T00:21:33.000Z', afirmativos: 44, negativos: 26 }),
        senate({ ...base, titulo: 'O.D. 577/2026 , Art. 1', descripcion: 'OD 577/26 TIT I CAP I ART 1', afirmativos: 72, negativos: 0 }),
      ])
    );
    expect(vote).toMatchObject({ yes: 44, no: 27, otherVotes: 1, isLaw: false });
  });

  it('prefiere el nombre completo del título a la sigla', () => {
    const titulo = 'Régimen de Incentivo para Inversiones Relevantes. O.D. 413/2026';
    const [vote] = parseSenate([senate({ titulo, proyecto: 'OD 413/26 - RIIR', descripcion: 'SE VOTA EN GENERAL' })]);
    expect(vote.bill).toBe('Régimen de Incentivo para Inversiones Relevantes');
    const [coded] = parseSenate([senate({ titulo: 'S-611/26-PL', proyecto: 'VANDALISMO RURAL' })]);
    expect(coded.bill).toBe('Vandalismo rural');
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

  it('marca como ley la aceptación de los cambios del Senado', () => {
    const [vote] = groupVotes(
      parseDeputies([
        deputies({
          titulo:
            'O.D. 709 - PRESUPUESTO GRAL DE LA ADMINISTRACIÓN NAC. PARA EL EJERCICIO FISCAL CORRESP. AL AÑO 2027. ACEPTACIÓN DE LAS MODIF. INTRODUCIDAS POR EL HSN.',
          votosAfirmativos: 144,
        }),
      ])
    );
    expect(vote).toMatchObject({
      bill: 'Presupuesto general de la administración nacional para el ejercicio fiscal correspondiente al año 2027',
      yes: 144,
      isLaw: true,
    });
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
    expect(readable('LEY 23.349 DE I.V.A. MODIF.')).toBe('Ley 23.349 de IVA. Modificación');
    expect(readable('TRATADO ENTRE LA REP. ARGENTINA Y LA REP. DE CHILE')).toBe('Tratado entre la República Argentina y la República de Chile');
    expect(readable('TRATADO DE BUDAPEST')).toBe('Tratado de Budapest');
  });
});
