import { TILE_SIZE } from '../config';
import { emptyMask, isEmptyMask, maskKey, type TileMask } from '../physics/collision/heightMask';
import { TileCollisionMap, type TileGrid } from '../physics/collision/TileCollisionMap';

/** En qué capa(s) cae una forma. `top` = plataforma atravesable (ambas capas). */
export type LayerSpec = 'both' | 'A' | 'B' | 'top';

const BIT_A = 1;
const BIT_B = 2;
const BIT_TOP = 4;

function bitsOf(spec: LayerSpec): number {
  switch (spec) {
    case 'both':
      return BIT_A | BIT_B;
    case 'A':
      return BIT_A;
    case 'B':
      return BIT_B;
    case 'top':
      return BIT_TOP;
  }
}

/**
 * Construye un mapa de colisión rasterizando formas geométricas a píxeles
 * y cortándolas en tiles de 16×16 deduplicados (cada uno con su height mask).
 * Se usa para el nivel de pruebas; los niveles reales vendrán de Tiled (Fase 7).
 * Cada píxel se evalúa en su centro (x + 0.5, y + 0.5).
 */
export class LevelBuilder {
  private readonly pixels: Uint8Array;
  readonly cols: number;
  readonly rows: number;

  constructor(
    readonly width: number,
    readonly height: number,
  ) {
    if (width % TILE_SIZE !== 0 || height % TILE_SIZE !== 0) {
      throw new Error('El tamaño del nivel debe ser múltiplo de TILE_SIZE');
    }
    this.cols = width / TILE_SIZE;
    this.rows = height / TILE_SIZE;
    this.pixels = new Uint8Array(width * height);
  }

  /** Rellena por columnas desde `surface(x)` hasta `bottom`. `null` = sin suelo (pozo). */
  columns(x0: number, x1: number, surface: (x: number) => number | null, bottom = this.height, spec: LayerSpec = 'both'): this {
    const bits = bitsOf(spec);
    for (let x = Math.max(0, Math.floor(x0)); x < Math.min(this.width, Math.ceil(x1)); x++) {
      const top = surface(x + 0.5);
      if (top === null) continue;
      for (let y = Math.max(0, Math.round(top)); y < Math.min(this.height, bottom); y++) this.set(x, y, bits);
    }
    return this;
  }

  rect(x0: number, y0: number, x1: number, y1: number, spec: LayerSpec = 'both'): this {
    return this.fill(x0, y0, x1, y1, () => true, spec);
  }

  /** Anillo (para loops). `specAt` decide la capa de cada píxel; `null` lo excluye. */
  ring(cx: number, cy: number, rIn: number, rOut: number, specAt: (x: number, y: number) => LayerSpec | null): this {
    for (let y = Math.floor(cy - rOut); y < Math.ceil(cy + rOut); y++) {
      for (let x = Math.floor(cx - rOut); x < Math.ceil(cx + rOut); x++) {
        const dx = x + 0.5 - cx;
        const dy = y + 0.5 - cy;
        const d = Math.hypot(dx, dy);
        if (d < rIn || d > rOut) continue;
        const spec = specAt(x + 0.5, y + 0.5);
        if (spec) this.set(x, y, bitsOf(spec));
      }
    }
    return this;
  }

  /** Rellena los píxeles de la caja donde `inside(x, y)` sea verdadero. */
  fill(x0: number, y0: number, x1: number, y1: number, inside: (x: number, y: number) => boolean, spec: LayerSpec = 'both'): this {
    const bits = bitsOf(spec);
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(this.height, Math.ceil(y1)); y++) {
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(this.width, Math.ceil(x1)); x++) {
        if (inside(x + 0.5, y + 0.5)) this.set(x, y, bits);
      }
    }
    return this;
  }

  /** Vacía una caja en todas las capas. */
  clear(x0: number, y0: number, x1: number, y1: number): this {
    for (let y = Math.max(0, y0); y < Math.min(this.height, y1); y++) {
      for (let x = Math.max(0, x0); x < Math.min(this.width, x1); x++) this.pixels[y * this.width + x] = 0;
    }
    return this;
  }

  build(): TileCollisionMap {
    const tileset: TileMask[] = [emptyMask()];
    const index = new Map<string, number>([[maskKey(emptyMask()), 0]]);
    const grids: [TileGrid, TileGrid, TileGrid] = [
      { tiles: new Uint16Array(this.cols * this.rows) },
      { tiles: new Uint16Array(this.cols * this.rows) },
      { tiles: new Uint16Array(this.cols * this.rows) },
    ];
    const bits = [BIT_A, BIT_B, BIT_TOP] as const;

    for (let row = 0; row < this.rows; row++) {
      for (let col = 0; col < this.cols; col++) {
        bits.forEach((bit, g) => {
          const mask = this.extract(col, row, bit);
          if (isEmptyMask(mask)) return;
          const key = maskKey(mask);
          let id = index.get(key);
          if (id === undefined) {
            id = tileset.length;
            if (id > 0xffff) throw new Error('Demasiados tiles distintos');
            tileset.push(mask);
            index.set(key, id);
          }
          const grid = grids[g];
          if (grid) grid.tiles[row * this.cols + col] = id;
        });
      }
    }
    return new TileCollisionMap(this.cols, this.rows, tileset, [grids[0], grids[1]], grids[2]);
  }

  private extract(col: number, row: number, bit: number): TileMask {
    const mask = emptyMask();
    for (let y = 0; y < TILE_SIZE; y++) {
      const py = row * TILE_SIZE + y;
      for (let x = 0; x < TILE_SIZE; x++) {
        const px = col * TILE_SIZE + x;
        if ((this.pixels[py * this.width + px] ?? 0) & bit) mask[y * TILE_SIZE + x] = 1;
      }
    }
    return mask;
  }

  private set(x: number, y: number, bits: number): void {
    const i = y * this.width + x;
    this.pixels[i] = (this.pixels[i] ?? 0) | bits;
  }
}
