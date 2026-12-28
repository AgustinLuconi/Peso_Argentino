import { describe, expect, it } from 'vitest';
import { parseFavorites, toggleIn } from '../favorites';

const empty = { assets: [], dollars: [] };

describe('Favoritos', () => {
  it('agrega al final y quita, sin mezclar las listas', () => {
    const one = toggleIn(toggleIn(empty, 'assets', 'GGAL'), 'assets', 'YPFD');
    expect(one).toEqual({ assets: ['GGAL', 'YPFD'], dollars: [] });
    expect(toggleIn(one, 'assets', 'GGAL').assets).toEqual(['YPFD']);
    expect(toggleIn(one, 'dollars', 'mep')).toEqual({ assets: ['GGAL', 'YPFD'], dollars: ['mep'] });
  });

  it('rescata lo que sirve de un dato guardado roto', () => {
    expect(parseFavorites('{"assets":["GGAL",3,"GGAL"],"dollars":"x"}')).toEqual({ assets: ['GGAL'], dollars: [] });
    expect(parseFavorites('{roto')).toEqual(empty);
    expect(parseFavorites(null)).toEqual(empty);
  });
});
