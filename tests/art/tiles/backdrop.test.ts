import { describe, expect, it } from 'vitest';
import { BARRANCAS_BACKDROP, signBand, cloudsBand, glareImage, hillsBand, islandsBand, loopNoise, riverBand, seamGap, skyImage, treesBand } from '../../../src/art/tiles/backdrop';
import { backdropLayout } from '../../../src/art/tiles/backdropLayouts';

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

describe('fondo de Barrancas', () => {
  it('las lomas empalman y tocan el borde de abajo', () => {
    const hills = hillsBand(512, 128, BARRANCAS_BACKDROP);
    expect(seamGap(hills)).toBeLessThanOrEqual(2);
    for (let x = 0; x < hills.width; x++) expect(hills.pixels[(hills.height - 1) * hills.width + x]).toBeGreaterThanOrEqual(0);
  });

  it('cada zona tiene su fondo, con claves de textura distintas', () => {
    const a = backdropLayout('costanera');
    const b = backdropLayout('barrancas');
    const keys = [a.skyKey, ...a.bands.map((x) => x.key), b.skyKey, ...b.bands.map((x) => x.key)];
    expect(new Set(keys).size).toBe(keys.length);
    expect(b.sky().pixels.every((c) => c >= 0)).toBe(true);
    expect(backdropLayout('zona-inventada')).toBe(a);
  });
  it('el cartel de PARANÁ aparece una sola vez en su banda, con el resto transparente', () => {
    const img = signBand(1024, 110, BARRANCAS_BACKDROP);
    const cols = Array.from({ length: img.width }, (_, x) => Array.from({ length: img.height }, (_, y) => img.pixels[y * img.width + x] ?? -1).some((c) => c >= 0));
    expect(cols[0]).toBe(false);
    expect(cols[img.width - 1]).toBe(false);
    expect(cols[img.width / 2]).toBe(true);
    // Hay letra blanca.
    expect(img.pixels.includes(BARRANCAS_BACKDROP.sign?.letter ?? -2)).toBe(true);
  });
});
