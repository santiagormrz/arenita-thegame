import { describe, expect, it } from 'vitest';
import { ALASKA_REFERENCE, ARENITA_REFERENCE, SANTI_REFERENCE } from '../../src/art/sprites/data/referenceFrames';
import { ARENITA_LAYOUT } from '../../src/art/sprites/arenita';
import { decodeBase64, decodeFrame, frontmost, ReferenceSprites, shadeTable } from '../../src/art/sprites/reference';
import { Raster } from '../../src/art/pixel/Raster';

const count = (r: Raster) => r.data.reduce((n, v) => n + (v !== 0 ? 1 : 0), 0);

describe('cuadros de la referencia', () => {
  it('decodifica base64 igual que el estándar', () => {
    expect([...decodeBase64('AAEC/w==')]).toEqual([0, 1, 2, 255]);
    expect([...decodeBase64('TWFu')]).toEqual([77, 97, 110]);
  });

  it('cada recorte tiene los píxeles que dice y usa colores de su paleta', () => {
    for (const sheet of [ARENITA_REFERENCE, ALASKA_REFERENCE, SANTI_REFERENCE]) {
      for (const ref of sheet.frames) {
        const { pixels } = decodeFrame(ref);
        expect(pixels.length).toBe(ref.w * ref.h);
        expect(Math.max(...pixels)).toBeLessThan(sheet.palette.length);
      }
    }
  });

  it('ubicar un cuadro no recorta nada (entra entero en el cuadro del juego)', () => {
    const sprites = new ReferenceSprites(ARENITA_REFERENCE, ARENITA_LAYOUT, 'idle0');
    for (const ref of ARENITA_REFERENCE.frames) {
      const visible = decodeFrame(ref).pixels.reduce((n, v) => n + (v !== 0 ? 1 : 0), 0);
      const air = ref.name.startsWith('jump') && ref.name !== 'jumpCrouch';
      expect(count(sprites.place(ref.name, { air })), ref.name).toBe(visible);
      expect(count(sprites.place(ref.name, { air: true, flipY: true })), ref.name).toBe(visible);
    }
  });

  it('la bolita es redonda, con contorno, y gira', () => {
    const sprites = new ReferenceSprites(ARENITA_REFERENCE, ARENITA_LAYOUT, 'idle0');
    const a = sprites.ball('sneak', 0, 12);
    const b = sprites.ball('sneak', 1, 12);
    expect(count(a)).toBeGreaterThan(Math.PI * 11 * 11);
    expect(count(a)).toBeLessThan(Math.PI * 13 * 13);
    expect([...a.data]).not.toEqual([...b.data]);
  });

  it('la sombra de cada color es más oscura (o el mismo si no hay)', () => {
    const shade = shadeTable([0, 0xffffff, 0x808080, 0x000000]);
    expect(shade).toEqual([0, 2, 3, 3]);
  });

  it('frontmost encuentra lo más adelantado en una franja', () => {
    const r = new Raster(10, 10);
    r.set(3, 2, 1);
    r.set(7, 5, 1);
    expect(frontmost(r, 0, 4)).toEqual([3, 2]);
    expect(frontmost(r, 0, 9)).toEqual([7, 5]);
  });
});
