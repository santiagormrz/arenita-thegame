import { describe, expect, it } from 'vitest';
import { ALASKA_LAYOUT, alaskaSheet } from '../../../src/art/sprites/alaska';
import { ARENITA_LAYOUT, arenitaSheet } from '../../../src/art/sprites/arenita';
import { downscaleGrid, scaledSize } from '../../../src/art/sprites/downscale';
import { rasterBottom } from '../../../src/art/sprites/feet';
import type { Raster } from '../../../src/art/pixel/Raster';

const grid = (w: number, h: number, f: (x: number, y: number) => number) => ({
  w,
  h,
  pixels: Uint8Array.from({ length: w * h }, (_, i) => f(i % w, Math.floor(i / w))),
});

describe('downscaleGrid', () => {
  it('achica al tamaño pedido y deja igual una escala de 1', () => {
    const g = grid(40, 20, () => 2);
    const s = downscaleGrid(g, 0.75, 1);
    expect([s.w, s.h]).toEqual([scaledSize(40, 0.75), scaledSize(20, 0.75)]);
    expect([...s.pixels].every((c) => c === 2)).toBe(true);
    expect(downscaleGrid(g, 1, 1)).toBe(g);
  });

  it('conserva el contorno de un cuadrado de 1 px de borde', () => {
    const g = grid(16, 16, (x, y) => (x === 0 || y === 0 || x === 15 || y === 15 ? 1 : 3));
    const s = downscaleGrid(g, 0.75, 1);
    for (let i = 0; i < s.w; i++) {
      expect(s.pixels[i]).toBe(1);
      expect(s.pixels[(s.h - 1) * s.w + i]).toBe(1);
    }
    expect(s.pixels[Math.floor(s.h / 2) * s.w + Math.floor(s.w / 2)]).toBe(3);
  });

  it('lo casi vacío queda vacío', () => {
    const g = grid(8, 8, (x, y) => (x === 3 && y === 3 ? 2 : 0));
    expect([...downscaleGrid(g, 0.5, 1).pixels].every((c) => c === 0)).toBe(true);
  });
});

describe('Arenita más chica que Alaska', () => {
  const height = (r: Raster) => {
    let top = r.height;
    for (let y = 0; y < r.height && top === r.height; y++) for (let x = 0; x < r.width; x++) if (r.data[y * r.width + x]) top = y;
    return rasterBottom(r) - top;
  };
  it('de pie mide unos 30 px y queda bastante más baja que Alaska', () => {
    const a = arenitaSheet().frames.find((f) => f.name === 'stand')?.raster;
    const b = alaskaSheet().frames.find((f) => f.name === 'stand')?.raster;
    if (!a || !b) throw new Error('sin cuadros');
    expect(height(a)).toBeLessThanOrEqual(32);
    expect(height(a)).toBeLessThan(height(b) * 0.7);
    // Sigue apoyada en el piso físico.
    expect(rasterBottom(a)).toBe(ARENITA_LAYOUT.ground);
    expect(rasterBottom(b)).toBe(ALASKA_LAYOUT.ground);
  });
});
