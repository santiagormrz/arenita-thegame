import { describe, expect, it } from 'vitest';
import { ZONE_LIGHTING, findLights, zoneLighting } from '../../../src/art/fx/zoneLighting';
import { zoneArt } from '../../../src/art/tiles/zones';
import { ZONES } from '../../../src/levels/catalog';

describe('iluminación por zona', () => {
  it('cada zona del juego tiene luz, y sus luces existen en el tileset', () => {
    for (const z of ZONES) {
      const light = zoneLighting(z.id);
      expect(light, z.id).not.toBeNull();
      const stamps = zoneArt(z.id).tileset().stamps;
      for (const lamp of light?.lamps ?? []) expect(stamps[lamp.stamp], `${z.id}/${lamp.stamp}`).toBeDefined();
    }
    expect(zoneLighting('nada')).toBeNull();
  });

  it('ubica la bombita a partir del tile de arriba a la izquierda de la figura', () => {
    const stamps = { farol: { col: 3, row: 1 }, banco: { col: 5, row: 0 } };
    const tileset = { firstgid: 100, columns: 8 };
    const tiles = [
      { gid: 100 + 1 * 8 + 3, x: 32, y: 64 },
      { gid: 100 + 1 * 8 + 3 + 8, x: 32, y: 80 }, // segundo tile del farol: no repite la luz
      { gid: 100 + 5, x: 200, y: 64 },
    ];
    expect(findLights(tiles, tileset, stamps, [{ stamp: 'farol', points: [[8, 7]] }])).toEqual([{ x: 40, y: 71 }]);
  });

  it('el tono nunca aclara la escena (se multiplica)', () => {
    for (const l of Object.values(ZONE_LIGHTING)) {
      expect(l.vignette).toBeGreaterThan(0);
      expect(l.vignette).toBeLessThan(0.6);
      expect(l.grade).toBeLessThanOrEqual(0xffffff);
    }
  });
});
