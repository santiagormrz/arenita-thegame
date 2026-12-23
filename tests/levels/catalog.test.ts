import { describe, expect, it } from 'vitest';
import { FIRST_LEVEL, LEVELS, levelEntry, nextLevel, SANDBOX_LEVEL } from '../../src/levels/catalog';

describe('catálogo de niveles', () => {
  it('los actos van en orden y el último no tiene siguiente', () => {
    expect(FIRST_LEVEL).toBe('costanera-1');
    expect(nextLevel('costanera-1')).toBe('costanera-2');
    expect(nextLevel('costanera-2')).toBe('barrancas-1');
    expect(nextLevel('barrancas-1')).toBe('barrancas-2');
    expect(nextLevel('barrancas-2')).toBe('tunel-1');
    expect(nextLevel('tunel-1')).toBe('tunel-2');
    expect(nextLevel('tunel-2')).toBe('centro-1');
    expect(nextLevel('centro-1')).toBe('centro-2');
    expect(nextLevel('centro-2')).toBe('techos-1');
    expect(nextLevel('techos-1')).toBe('techos-2');
    expect(nextLevel('techos-2')).toBe('vicoer-1');
    expect(nextLevel('vicoer-1')).toBe('vicoer-2');
    expect(nextLevel('vicoer-2')).toBe('casa-1');
    expect(nextLevel('casa-1')).toBeNull();
    expect(nextLevel(SANDBOX_LEVEL)).toBeNull();
  });
  it('un id desconocido cae en el primer acto', () => {
    expect(levelEntry('nada').id).toBe(FIRST_LEVEL);
    expect(LEVELS.filter((l) => l.file === null).map((l) => l.id)).toEqual([SANDBOX_LEVEL]);
  });
});
