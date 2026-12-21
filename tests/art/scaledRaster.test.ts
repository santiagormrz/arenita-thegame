import { describe, expect, it } from 'vitest';
import { compose, Raster } from '../../src/art/pixel/Raster';
import { ScaledRaster } from '../../src/art/pixel/ScaledRaster';

describe('ScaledRaster', () => {
  it('dibuja en unidades lógicas con k píxeles por unidad', () => {
    const r = new ScaledRaster(10, 10, 2);
    expect(r.width).toBe(20);
    r.ellipse(5, 5, 2, 2, 3);
    expect(r.get(10, 10)).toBe(3);
    expect(r.peek(5, 5)).toBe(3);
    expect(r.get(0, 0)).toBe(0);
    r.dot(1, 1, 4);
    expect([r.get(2, 2), r.get(3, 3), r.get(4, 4)]).toEqual([4, 4, 0]);
  });
  it('compose conserva la escala y contornea con 1 píxel real', () => {
    const layer = new ScaledRaster(8, 8, 2).ellipse(4, 4, 2, 2, 2);
    const out = compose(8, 8, [{ layer, outline: true }], 1);
    expect(out).toBeInstanceOf(ScaledRaster);
    expect(out.width).toBe(16);
    expect(out.scale).toBe(2);
    expect(new Raster(4, 4).scale).toBe(1);
  });
});
