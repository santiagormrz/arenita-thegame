import { TILE_SIZE } from '../../config';
import type { TileMask } from './heightMask';
import type { CollisionMap, Dir, Layer } from './types';

/** Grilla de tiles: índice al tileset por celda (0 = vacío). */
export interface TileGrid {
  readonly tiles: Uint16Array;
}

/**
 * Mapa de colisión hecho de tiles con máscara de altura.
 * - `planes[0]` y `planes[1]`: sólidos de la capa A y B.
 * - `top`: plataformas atravesables (solo sólidas para sensores hacia abajo, en ambas capas).
 * Fuera del mapa: los costados son pared, arriba y abajo es vacío.
 */
export class TileCollisionMap implements CollisionMap {
  readonly width: number;
  readonly height: number;

  constructor(
    readonly cols: number,
    readonly rows: number,
    /** Tileset compartido; el índice 0 es siempre la máscara vacía. */
    readonly tileset: readonly TileMask[],
    readonly planes: readonly [TileGrid, TileGrid],
    readonly top: TileGrid,
  ) {
    this.width = cols * TILE_SIZE;
    this.height = rows * TILE_SIZE;
  }

  isSolid(x: number, y: number, layer: Layer, dir: Dir): boolean {
    const px = Math.floor(x);
    const py = Math.floor(y);
    if (px < 0 || px >= this.width) return true;
    if (py < 0 || py >= this.height) return false;
    if (this.solidIn(this.planes[layer], px, py)) return true;
    return dir === 'down' && this.solidIn(this.top, px, py);
  }

  /** Índice de tile en una grilla (para render y debug). */
  tileAt(grid: TileGrid, col: number, row: number): number {
    if (col < 0 || row < 0 || col >= this.cols || row >= this.rows) return 0;
    return grid.tiles[row * this.cols + col] ?? 0;
  }

  private solidIn(grid: TileGrid, px: number, py: number): boolean {
    const tile = grid.tiles[Math.floor(py / TILE_SIZE) * this.cols + Math.floor(px / TILE_SIZE)] ?? 0;
    if (tile === 0) return false;
    const mask = this.tileset[tile];
    return mask !== undefined && mask[(py % TILE_SIZE) * TILE_SIZE + (px % TILE_SIZE)] === 1;
  }
}
