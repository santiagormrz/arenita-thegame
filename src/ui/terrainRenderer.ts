import type Phaser from 'phaser';
import { TILE_SIZE } from '../config';
import { fixTileCulling } from '../core/scaling';
import { paintGround } from '../art/tiles/groundPainter';
import type { GroundStyle } from '../art/tiles/zones';
import type { TileCollisionMap } from '../physics/collision/TileCollisionMap';

const TILES_PER_ROW = 64;

/**
 * Dibuja el suelo de un nivel a partir de su mapa de colisión (ver `paintGround`): sube los
 * tiles distintos a una textura y arma un tilemap de Phaser con ellos.
 */
export function renderTerrain(scene: Phaser.Scene, map: TileCollisionMap, key: string, style: GroundStyle): Phaser.Tilemaps.TilemapLayer {
  const painted = paintGround(
    {
      cols: map.cols,
      rows: map.rows,
      tileSize: TILE_SIZE,
      solid: (col, row) => {
        const a = map.tileset[map.tileAt(map.planes[0], col, row)];
        const b = map.tileset[map.tileAt(map.planes[1], col, row)];
        if (!a || !b) return a ?? b ?? null;
        return a.map((v, i) => v | (b[i] ?? 0));
      },
      top: (col, row) => map.tileset[map.tileAt(map.top, col, row)] ?? null,
    },
    style,
  );

  const canvasRows = Math.max(1, Math.ceil(painted.tiles.length / TILES_PER_ROW));
  const canvas = document.createElement('canvas');
  canvas.width = TILES_PER_ROW * TILE_SIZE;
  canvas.height = canvasRows * TILE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Sin contexto 2D');
  const img = ctx.createImageData(canvas.width, canvas.height);
  painted.tiles.forEach((tile, i) => {
    const ox = (i % TILES_PER_ROW) * TILE_SIZE;
    const oy = Math.floor(i / TILES_PER_ROW) * TILE_SIZE;
    for (let y = 0; y < TILE_SIZE; y++)
      for (let x = 0; x < TILE_SIZE; x++) {
        const color = tile[y * TILE_SIZE + x] ?? -1;
        if (color < 0) continue;
        const p = ((oy + y) * img.width + ox + x) * 4;
        img.data[p] = (color >> 16) & 255;
        img.data[p + 1] = (color >> 8) & 255;
        img.data[p + 2] = color & 255;
        img.data[p + 3] = 255;
      }
  });
  ctx.putImageData(img, 0, 0);

  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, canvas);
  const tilemap = scene.make.tilemap({ data: painted.data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
  const tileset = tilemap.addTilesetImage(key, key, TILE_SIZE, TILE_SIZE, 0, 0);
  if (!tileset) throw new Error('No se pudo crear el tileset del suelo');
  const layer = tilemap.createLayer(0, tileset, 0, 0);
  if (!layer) throw new Error('No se pudo crear la capa del suelo');
  return fixTileCulling(layer, TILE_SIZE);
}
