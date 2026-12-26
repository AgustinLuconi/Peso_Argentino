import { describe, expect, it } from 'vitest';
import { lastPoint, parseBcraRows, toMonthly } from '../bcraSeries';

const raw = {
  results: [
    {
      idVariable: 1,
      detalle: [
        { fecha: '2026-12-22', valor: 52115 },
        { fecha: '2026-12-21', valor: 52131 },
        { fecha: '2026-11-30', valor: 50000 },
      ],
    },
  ],
};

describe('Series del BCRA', () => {
  it('ordena por fecha y toma el último y el anterior', () => {
    expect(lastPoint(parseBcraRows(raw))).toEqual({ date: '2026-12-22', value: 52115, previous: 52131 });
  });

  it('se queda con el último dato de cada mes', () => {
    expect(toMonthly(parseBcraRows(raw)).map((r) => r.value)).toEqual([50000, 52115]);
  });

  it('una respuesta inesperada no produce datos', () => {
    expect(parseBcraRows({ results: [] })).toEqual([]);
    expect(lastPoint(null)).toBeNull();
  });
});
