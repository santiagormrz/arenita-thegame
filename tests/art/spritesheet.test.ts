import { describe, expect, it } from 'vitest';
import { arenitaSheet } from '../../src/art/sprites/arenita';
import { frameAt, packSheet, SHEET_COLUMNS, validateSheet } from '../../src/art/spritesheet';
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
    // El borde de abajo del último píxel cae justo en el piso (con la densidad del dibujo).
    const d = spec.density ?? 1;
    expect((lowest + 1 - spec.originY) / d).toBe(PHYS.standHeightRadius + 1);
  });

  it('detecta animaciones rotas', () => {
    const broken = { ...spec, animations: { x: { frames: ['nada'], timing: { kind: 'fixed', frames: 1 }, loop: true } } } as const;
    expect(validateSheet(broken)).toEqual(['x: falta el cuadro nada']);
  });
});

describe('hojas de Alaska y de objetos', () => {
  it('son válidas y Alaska apoya en el piso físico', async () => {
    const { alaskaSheet } = await import('../../src/art/sprites/alaska');
    const { propsSheet } = await import('../../src/art/sprites/props');
    const dog = alaskaSheet();
    expect(validateSheet(dog)).toEqual([]);
    expect(validateSheet(propsSheet())).toEqual([]);
    const stand = dog.frames.find((f) => f.name === 'stand');
    if (!stand) throw new Error('falta stand');
    let lowest = -1;
    for (let y = 0; y < dog.frameHeight; y++)
      for (let x = 0; x < dog.frameWidth; x++) if (stand.raster.get(x, y) !== 0) lowest = y;
    const d = dog.density ?? 1;
    expect((lowest + 1 - dog.originY) / d).toBe(PHYS.standHeightRadius + 1);
  });
  it('Alaska tiene todas las animaciones de Arenita', async () => {
    const { ALASKA_ANIMATIONS } = await import('../../src/art/sprites/alaska');
    for (const name of Object.keys(arenitaSheet().animations)) expect(ALASKA_ANIMATIONS[name], name).toBeDefined();
  });
});

describe('hoja de enemigos', () => {
  it('es válida y tiene una animación por cada pose de enemigo y bichito', async () => {
    const { enemiesSheet } = await import('../../src/art/sprites/enemies');
    const { createEnemy } = await import('../../src/entities/enemies/createEnemy');
    const sheet = enemiesSheet();
    expect(validateSheet(sheet)).toEqual([]);
    const poses = ['vacuum', 'vacuumTurn', 'mosquito', 'fishUp', 'fishDown', 'pigeon', 'pigeonWarn', 'pigeonDive', 'pigeonFly', 'butterfly', 'bird', 'poof'];
    for (const p of poses) expect(sheet.animations[p], p).toBeDefined();
    for (const kind of ['vacuum', 'mosquito', 'fish', 'pigeon'] as const) {
      expect(sheet.animations[createEnemy({ kind, x: 0, y: 0 }).pose], kind).toBeDefined();
    }
  });

  it('frameAt: avanza, hace loop y, si no, queda en el último', () => {
    const def = { frames: ['a', 'b', 'c'], timing: { kind: 'fixed' as const, frames: 2 }, loop: true };
    expect([0, 1, 2, 4, 6, 7].map((t) => frameAt(def, t))).toEqual(['a', 'a', 'b', 'c', 'a', 'a']);
    expect(frameAt({ ...def, loop: false }, 100)).toBe('c');
    expect(frameAt({ ...def, loopFrom: 1 }, 6)).toBe('b');
  });
});

describe('hojas a 2× (Santi, snorkel) y anclas de cabeza', () => {
  it('Santi y el snorkel son hojas válidas con densidad 2', async () => {
    const { santiSheet } = await import('../../src/art/sprites/santi');
    const { snorkelSheet } = await import('../../src/art/sprites/snorkel');
    for (const sheet of [santiSheet(), snorkelSheet()]) {
      expect(validateSheet(sheet)).toEqual([]);
      expect(sheet.density).toBe(2);
      for (const f of sheet.frames) expect(f.raster.width).toBe(sheet.frameWidth);
    }
  });

  it('Arenita y Alaska saben dónde tienen la cabeza (salvo hechas bolita)', async () => {
    const { alaskaSheet } = await import('../../src/art/sprites/alaska');
    for (const sheet of [arenitaSheet(), alaskaSheet()]) {
      const missing = sheet.frames.filter((f) => !f.head && !f.name.startsWith('ball')).map((f) => f.name);
      expect(missing).toEqual([]);
    }
  });
});
