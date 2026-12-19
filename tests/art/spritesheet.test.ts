import { describe, expect, it } from 'vitest';
import { arenitaSheet } from '../../src/art/sprites/arenita';
import { packSheet, SHEET_COLUMNS, validateSheet } from '../../src/art/spritesheet';
import { PHYS } from '../../src/physics/constants';

describe('hoja de Arenita', () => {
  const spec = arenitaSheet();

  it('es válida', () => {
    expect(validateSheet(spec)).toEqual([]);
  });

  it('empaqueta en una grilla de cuadros', () => {
    const packed = packSheet(spec);
    expect(packed.width).toBe(SHEET_COLUMNS * spec.frameWidth);
    expect(packed.height).toBe(Math.ceil(spec.frames.length / SHEET_COLUMNS) * spec.frameHeight);
    expect(packed.rgba.length).toBe(packed.width * packed.height * 4);
    expect(packed.frames).toHaveLength(spec.frames.length);
  });

  it('las patas de pie apoyan en el piso físico', () => {
    const stand = spec.frames.find((f) => f.name === 'stand');
    if (!stand) throw new Error('falta stand');
    let lowest = -1;
    for (let y = 0; y < spec.frameHeight; y++)
      for (let x = 0; x < spec.frameWidth; x++) if (stand.raster.get(x, y) !== 0) lowest = y;
    expect(lowest - spec.originY).toBe(PHYS.standHeightRadius);
  });

  it('detecta animaciones rotas', () => {
    const broken = { ...spec, animations: { x: { frames: ['nada'], timing: { kind: 'fixed', frames: 1 }, loop: true } } } as const;
    expect(validateSheet(broken)).toEqual(['x: falta el cuadro nada']);
  });
});
