import { describe, expect, it } from 'vitest';
import { overrideTextureKey, parseOverrides } from '../../src/art/overrides';

describe('parseOverrides', () => {
  it('acepta entradas válidas y descarta el resto', () => {
    const warnings: string[] = [];
    const m = parseOverrides({ arenita: 'arenita.png', mala: '../x.png', num: 3 }, (w) => warnings.push(w));
    expect([...m]).toEqual([['arenita', 'arenita.png']]);
    expect(warnings).toHaveLength(2);
  });
  it('manifiesto vacío o inválido', () => {
    expect(parseOverrides({}).size).toBe(0);
    expect(parseOverrides([]).size).toBe(0);
    expect(parseOverrides(null).size).toBe(0);
  });
  it('clave de textura propia', () => {
    expect(overrideTextureKey('arenita')).toBe('arenita--override');
  });
});
