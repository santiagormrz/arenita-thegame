import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { COSTANERA_GROUND as S } from '../../../src/art/tiles/costanera';
import { BARRANCAS_GROUND as G } from '../../../src/art/tiles/barrancas';
import { grassDepth, GROUND_BANDS, paintGround, type GroundSource } from '../../../src/art/tiles/groundPainter';
import { loadTiledLevel } from '../../../src/levels/tiled/loadTiled';
import type { TileCollisionMap } from '../../../src/physics/collision/TileCollisionMap';

const T = 16;
const FULL = new Uint8Array(T * T).fill(1);
/** Un piso plano: filas >= `ground` llenas; `holes` son columnas vacías. */
function flat(cols: number, rows: number, ground: number, holes: number[] = []): GroundSource {
  return {
    cols,
    rows,
    tileSize: T,
    solid: (c, r) => (r >= ground && !holes.includes(c) ? FULL : null),
    top: () => null,
  };
}
const pixel = (p: ReturnType<typeof paintGround>, wx: number, wy: number) => {
  const id = p.data[Math.floor(wy / T)]?.[Math.floor(wx / T)] ?? -1;
  return id < 0 ? -1 : (p.tiles[id]?.[(wy % T) * T + (wx % T)] ?? -1);
};

function fromMap(map: TileCollisionMap): GroundSource {
  return {
    cols: map.cols,
    rows: map.rows,
    tileSize: T,
    solid: (c, r) => map.tileset[map.tileAt(map.planes[0], c, r)] ?? map.tileset[map.tileAt(map.planes[1], c, r)] ?? null,
    top: (c, r) => map.tileset[map.tileAt(map.top, c, r)] ?? null,
  };
}

describe('pintor del suelo', () => {
  it('superficie con contorno, vereda clara y ladrillo debajo', () => {
    const p = paintGround(flat(4, 8, 2), S);
    expect(pixel(p, 20, 31)).toBe(-1);
    expect(pixel(p, 20, 32)).toBe(S.outline);
    expect(pixel(p, 20, 33)).toBe(S.curb[0]);
    expect(pixel(p, 20, 32 + GROUND_BANDS.curb + 1)).toBe(S.outline);
    const deep = pixel(p, 20, 60);
    expect([...S.brick, ...S.mortar]).toContain(deep);
  });

  it('suelo de pasto: borde dentado sin contorno abajo y bloques de tierra', () => {
    const p = paintGround(flat(8, 8, 2), G);
    const grass = G.grass ?? [];
    const depths = new Set<number>();
    for (let x = 0; x < 128; x++) {
      expect(pixel(p, x, 32)).toBe(G.outline);
      expect(pixel(p, x, 33)).toBe(grass[0]);
      const d = grassDepth(x);
      depths.add(d);
      expect(pixel(p, x, 32 + d + 1)).toBe(grass[3]);
    }
    expect(depths.size).toBeGreaterThan(1);
    expect([...G.brick, ...G.mortar]).toContain(pixel(p, 40, 80));
    expect(grassDepth(5)).toBe(grassDepth(5 + 64));
  });

  it('las paredes de un pozo llevan contorno', () => {
    const p = paintGround(flat(5, 6, 2, [2]), S);
    expect(pixel(p, 31, 50)).toBe(S.outline);
    expect(pixel(p, 48, 50)).toBe(S.outline);
    expect(pixel(p, 40, 50)).toBe(-1);
  });

  it('el borde del mapa no lleva contorno', () => {
    const p = paintGround(flat(3, 6, 2), S);
    expect(pixel(p, 0, 60)).not.toBe(S.outline);
  });

  it('los tiles iguales se reutilizan: un mar de ladrillo deja pocos tiles', () => {
    const p = paintGround(flat(40, 30, 2), S);
    expect(p.tiles.length).toBeLessThan(120);
  });

  it('los actos de la Costanera no generan demasiados tiles distintos', () => {
    for (const file of ['costanera-1', 'costanera-2']) {
      const { level } = loadTiledLevel(JSON.parse(readFileSync(join(process.cwd(), 'public', 'levels', `${file}.tmj`), 'utf8')));
      const p = paintGround(fromMap(level.map), S);
      // Entra en una textura de 1024×1024 (64×64 tiles).
      expect(p.tiles.length, file).toBeLessThan(64 * 64);
    }
  }, 30_000);
});
