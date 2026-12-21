import type Phaser from 'phaser';
import { TILE_SIZE } from '../config';
import { fixTileCulling } from '../core/scaling';
import type { TileCollisionMap } from '../physics/collision/TileCollisionMap';

/** Colores del nivel de pruebas en grises (debug de capas). */
const COLORS = {
  both: '#7c7c8c',
  onlyA: '#6f8f74',
  onlyB: '#6f7f9f',
  top: '#a08a6a',
  edge: '#a8a8b8',
} as const;

const TILES_PER_ROW = 32;

/**
 * Dibuja el mapa de colisión como un tilemap de Phaser (gris = ambas capas,
 * verde = solo A, azul = solo B, marrón = atravesable). Para el sandbox de física;
 * los niveles reales usarán tilesets de arte.
 */
export function renderCollisionMap(scene: Phaser.Scene, map: TileCollisionMap, key: string): Phaser.Tilemaps.TilemapLayer {
  const combos = new Map<string, number>();
  const data: number[][] = [];
  const order: [number, number, number][] = [];

  for (let row = 0; row < map.rows; row++) {
    const line: number[] = [];
    for (let col = 0; col < map.cols; col++) {
      const a = map.tileAt(map.planes[0], col, row);
      const b = map.tileAt(map.planes[1], col, row);
      const t = map.tileAt(map.top, col, row);
      if (a === 0 && b === 0 && t === 0) {
        line.push(-1);
        continue;
      }
      const k = `${a},${b},${t}`;
      let id = combos.get(k);
      if (id === undefined) {
        id = order.length;
        combos.set(k, id);
        order.push([a, b, t]);
      }
      line.push(id);
    }
    data.push(line);
  }

  const rows = Math.max(1, Math.ceil(order.length / TILES_PER_ROW));
  const canvas = document.createElement('canvas');
  canvas.width = TILES_PER_ROW * TILE_SIZE;
  canvas.height = rows * TILE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Sin contexto 2D');

  const solid = (mask: Uint8Array | undefined, x: number, y: number) =>
    mask !== undefined && x >= 0 && y >= 0 && x < TILE_SIZE && y < TILE_SIZE && mask[y * TILE_SIZE + x] === 1;

  order.forEach(([a, b, t], i) => {
    const ox = (i % TILES_PER_ROW) * TILE_SIZE;
    const oy = Math.floor(i / TILES_PER_ROW) * TILE_SIZE;
    const ma = map.tileset[a];
    const mb = map.tileset[b];
    const mt = map.tileset[t];
    for (let y = 0; y < TILE_SIZE; y++) {
      for (let x = 0; x < TILE_SIZE; x++) {
        const inA = a !== 0 && solid(ma, x, y);
        const inB = b !== 0 && solid(mb, x, y);
        const inT = t !== 0 && solid(mt, x, y);
        if (!inA && !inB && !inT) continue;
        let color: string = inA && inB ? COLORS.both : inA ? COLORS.onlyA : inB ? COLORS.onlyB : COLORS.top;
        // Borde claro donde la superficie da al vacío (dentro del tile).
        const above = (a !== 0 && solid(ma, x, y - 1)) || (b !== 0 && solid(mb, x, y - 1)) || (t !== 0 && solid(mt, x, y - 1));
        if (y > 0 && !above) color = COLORS.edge;
        ctx.fillStyle = color;
        ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    }
  });

  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, canvas);
  const tilemap = scene.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
  const tileset = tilemap.addTilesetImage(key, key, TILE_SIZE, TILE_SIZE, 0, 0);
  if (!tileset) throw new Error('No se pudo crear el tileset');
  const layer = tilemap.createLayer(0, tileset, 0, 0);
  if (!layer) throw new Error('No se pudo crear la capa');
  return fixTileCulling(layer, TILE_SIZE);
}
