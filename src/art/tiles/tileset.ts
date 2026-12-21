import { Raster } from '../pixel/Raster';

/** Una figura de decoración de varios tiles (se coloca entera en Tiled). */
export interface Stamp {
  /** Columna y fila del tile de arriba a la izquierda en el tileset. */
  col: number;
  row: number;
  /** Tamaño en tiles. */
  w: number;
  h: number;
}

export interface StampDef {
  name: string;
  w: number;
  h: number;
  /** Dibuja en un raster de (w×16)×(h×16). */
  draw: (r: Raster) => void;
}

/** Tileset de decoración: un raster de paleta con figuras acomodadas en una grilla. */
export interface DecoTileset {
  name: string;
  tileSize: number;
  columns: number;
  rows: number;
  palette: readonly number[];
  raster: Raster;
  stamps: Readonly<Record<string, Stamp>>;
}

/** Acomoda las figuras por filas (estantería) en `columns` columnas de tiles. */
export function packTileset(name: string, columns: number, tileSize: number, palette: readonly number[], defs: readonly StampDef[]): DecoTileset {
  const stamps: Record<string, Stamp> = {};
  let col = 0;
  let row = 0;
  let shelf = 0;
  for (const d of defs) {
    if (d.w > columns) throw new Error(`${d.name} es más ancho que el tileset`);
    if (col + d.w > columns) {
      row += shelf;
      col = 0;
      shelf = 0;
    }
    stamps[d.name] = { col, row, w: d.w, h: d.h };
    col += d.w;
    shelf = Math.max(shelf, d.h);
  }
  const rows = row + shelf;
  const raster = new Raster(columns * tileSize, rows * tileSize);
  for (const d of defs) {
    const s = stamps[d.name];
    if (!s) continue;
    const part = new Raster(d.w * tileSize, d.h * tileSize);
    d.draw(part);
    for (let y = 0; y < part.height; y++) {
      for (let x = 0; x < part.width; x++) {
        const c = part.get(x, y);
        if (c) raster.set(s.col * tileSize + x, s.row * tileSize + y, c);
      }
    }
  }
  return { name, tileSize, columns, rows, palette, raster, stamps };
}

/** GID local (0 = primer tile) de la celda (dx, dy) de una figura. */
export function stampTile(ts: DecoTileset, stamp: Stamp, dx: number, dy: number): number {
  return (stamp.row + dy) * ts.columns + stamp.col + dx;
}
