import { describe, expect, it } from 'vitest';
import { cloudsBand, glareImage, islandsBand, loopNoise, riverBand, seamGap, skyImage, treesBand } from '../../../src/art/tiles/backdrop';

describe('fondo de la Costanera', () => {
  it('el ruido se repite en su período', () => {
    for (const x of [0, 1.3, 7.9]) expect(loopNoise(x, 2.5, 8)).toBeCloseTo(loopNoise(x + 8, 2.5, 8));
  });

  it('las bandas empalman al repetirse', () => {
    for (const img of [cloudsBand(480, 76), islandsBand(512, 28), riverBand(256, 140), treesBand(384, 200, 70)]) {
      expect(seamGap(img)).toBeLessThanOrEqual(2);
    }
  });

  it('el cielo está lleno y el río también; islas y arboleda tocan el borde de abajo', () => {
    expect(skyImage(424, 240, 297, 92).pixels.every((c) => c >= 0)).toBe(true);
    expect(riverBand(256, 140).pixels.every((c) => c >= 0)).toBe(true);
    const islands = islandsBand(512, 28);
    for (let x = 0; x < islands.width; x++) expect(islands.pixels[(islands.height - 1) * islands.width + x]).toBeGreaterThanOrEqual(0);
    const trees = treesBand(384, 200, 70);
    for (let x = 0; x < trees.width; x++) expect(trees.pixels[150 * trees.width + x]).toBeGreaterThanOrEqual(0);
  });

  it('el brillo del sol deja transparente lo que no es brillo', () => {
    const g = glareImage(64, 60);
    expect(g.pixels.some((c) => c < 0)).toBe(true);
    expect(g.pixels.some((c) => c >= 0)).toBe(true);
  });
});
