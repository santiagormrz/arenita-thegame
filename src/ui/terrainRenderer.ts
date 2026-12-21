import type Phaser from 'phaser';
import { TILE_SIZE } from '../config';
import { fixTileCulling } from '../core/scaling';
import { emptyMask, maskKey, type TileMask } from '../physics/collision/heightMask';
import type { TileCollisionMap } from '../physics/collision/TileCollisionMap';
import { hash2 } from '../art/pixel/shapes';
import type { GroundStyle } from '../art/tiles/zones';

const TILES_PER_ROW = 32;
/** Grosor del borde claro (vereda) y de su sombra, en px desde la superficie. */
const EDGE = 2;
const EDGE_SHADE = 4;
/** Más abajo que esto (px), el relleno se oscurece. */
const DEEP = 12;

/**
 * Dibuja el suelo de un nivel a partir de su mapa de colisión: el borde de la superficie en piedra
 * clara y el relleno en ladrillo; las plataformas atravesables, en madera. Cada tile distinto
 * (máscara + lo que tiene arriba) se dibuja una vez y se arma un tilemap de Phaser.
 */
export function renderTerrain(scene: Phaser.Scene, map: TileCollisionMap, key: string, style: GroundStyle): Phaser.Tilemaps.TilemapLayer {
  const cols = map.cols;
  const rows = map.rows;
  const solidMask = (col: number, row: number): TileMask => {
    const a = map.tileset[map.tileAt(map.planes[0], col, row)];
    const b = map.tileset[map.tileAt(map.planes[1], col, row)];
    if (!a && !b) return EMPTY;
    const out = emptyMask();
    for (let i = 0; i < out.length; i++) out[i] = (a?.[i] ?? 0) | (b?.[i] ?? 0);
    return out;
  };
  const topMask = (col: number, row: number): TileMask => map.tileset[map.tileAt(map.top, col, row)] ?? EMPTY;

  const index = new Map<string, number>();
  const art: { solid: TileMask; above: TileMask; top: TileMask }[] = [];
  const data: number[][] = [];
  // Máscaras de la fila anterior (para no recalcular la de arriba).
  let prevRow: TileMask[] = Array.from({ length: cols }, () => EMPTY);
  for (let row = 0; row < rows; row++) {
    const line: number[] = [];
    const thisRow: TileMask[] = [];
    for (let col = 0; col < cols; col++) {
      const solid = solidMask(col, row);
      const top = topMask(col, row);
      thisRow.push(solid);
      if (solid === EMPTY && top === EMPTY) {
        line.push(-1);
        continue;
      }
      const above = prevRow[col] ?? EMPTY;
      const k = `${maskKey(solid)}|${maskKey(above)}|${maskKey(top)}`;
      let id = index.get(k);
      if (id === undefined) {
        id = art.length;
        index.set(k, id);
        art.push({ solid, above, top });
      }
      line.push(id);
    }
    prevRow = thisRow;
    data.push(line);
  }

  const canvasRows = Math.max(1, Math.ceil(art.length / TILES_PER_ROW));
  const canvas = document.createElement('canvas');
  canvas.width = TILES_PER_ROW * TILE_SIZE;
  canvas.height = canvasRows * TILE_SIZE;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Sin contexto 2D');
  const img = ctx.createImageData(canvas.width, canvas.height);
  art.forEach((t, i) => drawTile(img, (i % TILES_PER_ROW) * TILE_SIZE, Math.floor(i / TILES_PER_ROW) * TILE_SIZE, t.solid, t.above, t.top, style));
  ctx.putImageData(img, 0, 0);

  if (scene.textures.exists(key)) scene.textures.remove(key);
  scene.textures.addCanvas(key, canvas);
  const tilemap = scene.make.tilemap({ data, tileWidth: TILE_SIZE, tileHeight: TILE_SIZE });
  const tileset = tilemap.addTilesetImage(key, key, TILE_SIZE, TILE_SIZE, 0, 0);
  if (!tileset) throw new Error('No se pudo crear el tileset del suelo');
  const layer = tilemap.createLayer(0, tileset, 0, 0);
  if (!layer) throw new Error('No se pudo crear la capa del suelo');
  return fixTileCulling(layer, TILE_SIZE);
}

const EMPTY: TileMask = emptyMask();

function drawTile(img: ImageData, ox: number, oy: number, solid: TileMask, above: TileMask, top: TileMask, s: GroundStyle): void {
  const at = (m: TileMask, x: number, y: number) => (y < 0 ? (above[(TILE_SIZE + y) * TILE_SIZE + x] ?? 0) : (m[y * TILE_SIZE + x] ?? 0));
  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      let color = -1;
      if (solid[y * TILE_SIZE + x]) {
        // Profundidad: cuántos píxeles sólidos hay justo encima (mirando también el tile de arriba).
        let d = 0;
        while (d < DEEP + 1 && at(solid, x, y - d - 1)) d++;
        if (d < EDGE) color = s.edge;
        else if (d < EDGE_SHADE) color = s.edgeShade;
        else color = brick(x, y, d, s);
      } else if (top[y * TILE_SIZE + x]) {
        const firstRow = !top[(y - 1) * TILE_SIZE + x] || y === 0;
        color = firstRow ? s.plank : (x + y) % 7 === 0 ? s.plankDark : s.plank;
        if (!top[(y + 1) * TILE_SIZE + x] || y === TILE_SIZE - 1) color = s.plankDark;
      }
      if (color < 0) continue;
      const p = ((oy + y) * img.width + ox + x) * 4;
      img.data[p] = (color >> 16) & 255;
      img.data[p + 1] = (color >> 8) & 255;
      img.data[p + 2] = color & 255;
      img.data[p + 3] = 255;
    }
  }
}

/** Ladrillos de 16×8 trabados (el patrón se repite por tile, así hay pocos tiles distintos). */
function brick(x: number, y: number, depth: number, s: GroundStyle): number {
  const row = Math.floor(y / 8);
  const bx = (x + (row % 2) * 8) % 16;
  if (y % 8 === 7 || bx === 15) return depth > DEEP ? s.deep : s.fillDark;
  const n = hash2(Math.floor((x + (row % 2) * 8) / 16) + row * 3, row);
  if (depth > DEEP) return n < 0.3 ? s.fillDark : s.deep;
  if (y % 8 === 0 && bx < 14) return s.fillLight;
  return n < 0.25 ? s.fillDark : n > 0.8 ? s.fillLight : s.fill;
}
