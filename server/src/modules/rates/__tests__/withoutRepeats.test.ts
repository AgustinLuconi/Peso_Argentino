import { expect, it } from 'vitest';
import { withoutRepeats } from '../RatesService';

it('deja cada banco una sola vez, con su mejor tasa', () => {
  const row = (entidad: string, tnaClientes: number) => ({ entidad, tnaClientes, tnaNoClientes: 0 });
  expect(withoutRepeats([row('Comercio', 24), row('Bica', 24), row('Comercio', 24.25)])).toEqual([row('Comercio', 24.25), row('Bica', 24)]);
});
