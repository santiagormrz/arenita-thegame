import { describe, expect, it } from 'vitest';
import { AO, computeOcclusion } from '../../../src/art/tiles/ambientOcclusion';

const W = 400;
const H = 400;
const FLOOR = 250;
const at = (g: ReturnType<typeof computeOcclusion>, x: number, y: number): number => g.alpha[Math.floor(y / g.cell) * g.cols + Math.floor(x / g.cell)] ?? -1;

describe('computeOcclusion', () => {
  it('oscurece el aire junto al piso y se aclara al subir', () => {
    const g = computeOcclusion((_x, y) => y >= FLOOR, W, H);
    expect(at(g, 200, FLOOR - 6)).toBeGreaterThan(60);
    expect(at(g, 200, FLOOR - 20)).toBeLessThan(at(g, 200, FLOOR - 6));
    expect(at(g, 200, 20)).toBe(0);
  });

  it('no pinta lo sólido (ahí va el suelo encima)', () => {
    const g = computeOcclusion((_x, y) => y >= FLOOR, W, H);
    expect(at(g, 200, FLOOR + 10)).toBe(0);
  });

  it('un rincón queda más oscuro que el piso abierto, sin pasar del máximo', () => {
    const g = computeOcclusion((x, y) => y >= FLOOR || x >= 300, W, H);
    expect(at(g, 297, FLOOR - 6)).toBeGreaterThan(at(g, 150, FLOOR - 6));
    expect(Math.max(...g.alpha)).toBeLessThanOrEqual(Math.round(AO.maxAlpha * 255));
  });

  it('los bordes del nivel no oscurecen', () => {
    const g = computeOcclusion(() => false, W, H);
    expect(Math.max(...g.alpha)).toBe(0);
  });
});
