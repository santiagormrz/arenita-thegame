import type Phaser from 'phaser';
import type { DecoTileset } from '../art/tiles/tileset';
import { TILE_SIZE } from '../config';
import { fixTileCulling } from '../core/scaling';
import type { LevelArt } from '../levels/Level';
import { FLIP_H, FLIP_V, GID_MASK } from '../levels/tiled/format';

/**
 * Profundidades de la decoración: el fondo va detrás del suelo (lo que se hunde en una
 * pendiente queda tapado por el cordón) y el frente delante de los personajes.
 */
export const DECO_DEPTH = { back: -2.5, front: 5 } as const;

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

/** Arma la decoración de Tiled: capas de tiles (en la grilla) y objetos-tile (en posición libre). */
export function renderDeco(scene: Phaser.Scene, art: LevelArt, ts: DecoTileset): void {
  const set = art.tileset;
  if (!set) return;
  const key = registerDecoTileset(scene, ts);
  renderDecoLayers(scene, art, key, set.firstgid);
  renderDecoSprites(scene, art, key, set.firstgid, set.columns);
}

/** Las figuras sueltas: un `Blitter` por profundidad (cientos de tiles, muy barato). */
function renderDecoSprites(scene: Phaser.Scene, art: LevelArt, key: string, firstgid: number, columns: number): void {
  const texture = scene.textures.get(key);
  const blitters = {
    back: scene.add.blitter(0, 0, key).setDepth(DECO_DEPTH.back),
    front: scene.add.blitter(0, 0, key).setDepth(DECO_DEPTH.front),
  };
  for (const s of art.sprites) {
    const gid = s.gid & GID_MASK;
    if (gid < firstgid) continue;
    const local = gid - firstgid;
    const name = `t${local}`;
    if (!texture.has(name)) texture.add(name, 0, (local % columns) * TILE_SIZE, Math.floor(local / columns) * TILE_SIZE, TILE_SIZE, TILE_SIZE);
    const bob = blitters[s.depth].create(Math.round(s.x), Math.round(s.y), name);
    bob.setFlip((s.gid & FLIP_H) !== 0, (s.gid & FLIP_V) !== 0);
  }
}

function renderDecoLayers(scene: Phaser.Scene, art: LevelArt, key: string, firstgid: number): void {
  const set = { firstgid };
  art.layers.forEach((layer) => {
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
    fixTileCulling(out, TILE_SIZE).setDepth(DECO_DEPTH[layer.depth]);
  });
}
