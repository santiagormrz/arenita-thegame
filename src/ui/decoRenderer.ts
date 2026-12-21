import type Phaser from 'phaser';
import type { DecoTileset } from '../art/tiles/tileset';
import { TILE_SIZE } from '../config';
import { fixTileCulling } from '../core/scaling';
import type { LevelArt } from '../levels/Level';
import { FLIP_H, FLIP_V, GID_MASK } from '../levels/tiled/format';

/** Profundidades de las capas de decoración. */
export const DECO_DEPTH = { back: -1, front: 5 } as const;

/** Sube el tileset de decoración como textura (o usa el PNG de reemplazo, si se cargó). */
export function registerDecoTileset(scene: Phaser.Scene, ts: DecoTileset): string {
  const key = `deco-${ts.name}`;
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, ts.raster.width, ts.raster.height);
  if (!canvas) throw new Error('No se pudo crear el tileset de decoración');
  const ctx = canvas.getContext();
  const img = ctx.createImageData(ts.raster.width, ts.raster.height);
  ts.raster.data.forEach((c, i) => {
    if (!c) return;
    const col = ts.palette[c] ?? 0;
    img.data[i * 4] = (col >> 16) & 255;
    img.data[i * 4 + 1] = (col >> 8) & 255;
    img.data[i * 4 + 2] = col & 255;
    img.data[i * 4 + 3] = 255;
  });
  ctx.putImageData(img, 0, 0);
  canvas.refresh();
  return key;
}

/** Arma las capas de decoración de Tiled (fondo y frente) como tilemaps de Phaser. */
export function renderDeco(scene: Phaser.Scene, art: LevelArt, ts: DecoTileset): Phaser.Tilemaps.TilemapLayer[] {
  const set = art.tileset;
  if (!set) return [];
  const key = registerDecoTileset(scene, ts);
  return art.layers.map((layer) => {
    const data: number[][] = [];
    const flips: [number, number, number][] = [];
    for (let row = 0; row < layer.rows; row++) {
      const line: number[] = [];
      for (let col = 0; col < layer.cols; col++) {
        const raw = layer.gids[row * layer.cols + col] ?? 0;
        const gid = raw & GID_MASK;
        if (gid < set.firstgid) {
          line.push(-1);
          continue;
        }
        line.push(gid - set.firstgid);
        if (raw & (FLIP_H | FLIP_V)) flips.push([col, row, raw]);
      }
      data.push(line);
    }
    const tilemap = scene.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
    const tileset = tilemap.addTilesetImage(key, key, TILE_SIZE, TILE_SIZE, 0, 0);
    if (!tileset) throw new Error('No se pudo crear el tileset de decoración');
    const out = tilemap.createLayer(0, tileset, 0, 0);
    if (!out) throw new Error('No se pudo crear la capa de decoración');
    for (const [col, row, raw] of flips) {
      const tile = out.getTileAt(col, row);
      if (!tile) continue;
      tile.flipX = (raw & FLIP_H) !== 0;
      tile.flipY = (raw & FLIP_V) !== 0;
    }
    return fixTileCulling(out, TILE_SIZE).setDepth(DECO_DEPTH[layer.depth]);
  });
}
