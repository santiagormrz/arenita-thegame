/**
 * Apoya las figuras de decoración en el piso de verdad (la colisión), no en la grilla de tiles:
 * en una pendiente, una figura ancha toca en un solo punto y el resto quedaría flotando.
 */
import type { DecoTileset, Stamp } from '../../src/art/tiles/tileset';
import { Layer, type Dir } from '../../src/physics/collision/types';

export interface SolidMap {
  isSolid(x: number, y: number, layer: Layer, dir: Dir): boolean;
}

/** Cuánto busca el piso arriba y abajo del piso pedido (px). */
export const SEAT_REACH = 24;
/** Cuánto se hunden en el piso las figuras del fondo (quedan detrás del cordón). */
export const SEAT_SINK = 2;
/** Filas vacías abajo del dibujo que se compensan al apoyarlo (más son figuras colgadas en la pared). */
export const SEAT_FILL_MAX = 2;
/** Columnas que cuentan como base: su último píxel está a esto o menos del fondo del dibujo. */
const BASE_SLACK = 3;

/**
 * Columnas (px, relativas al borde izquierdo de la figura) donde la figura toca el piso: las que
 * tienen dibujo en la parte de abajo.
 */
export function baseColumns(ts: DecoTileset, st: Stamp): number[] {
  const w = st.w * ts.tileSize;
  const h = st.h * ts.tileSize;
  const x0 = st.col * ts.tileSize;
  const y0 = st.row * ts.tileSize;
  const bottoms: number[] = [];
  let lowest = -1;
  for (let x = 0; x < w; x++) {
    let b = -1;
    for (let y = h - 1; y >= 0 && b < 0; y--) if (ts.raster.get(x0 + x, y0 + y)) b = y;
    bottoms.push(b);
    lowest = Math.max(lowest, b);
  }
  return bottoms.flatMap((b, x) => (b >= 0 && b >= lowest - BASE_SLACK ? [x] : []));
}

/** Filas vacías debajo del dibujo de la figura (dentro de su recuadro de tiles). */
export function emptyRowsBelow(ts: DecoTileset, st: Stamp): number {
  const w = st.w * ts.tileSize;
  const h = st.h * ts.tileSize;
  const x0 = st.col * ts.tileSize;
  const y0 = st.row * ts.tileSize;
  for (let y = h - 1; y >= 0; y--) for (let x = 0; x < w; x++) if (ts.raster.get(x0 + x, y0 + y)) return h - 1 - y;
  return 0;
}

/** La superficie (primer píxel sólido con aire arriba) en la columna x cerca de `floor`, o null. */
export function surfaceNear(map: SolidMap, x: number, floor: number, reach = SEAT_REACH): number | null {
  const solid = (y: number) => map.isSolid(x, y, Layer.A, 'down') || map.isSolid(x, y, Layer.B, 'down');
  for (let y = floor - reach; y <= floor + reach; y++) if (solid(y) && !solid(y - 1)) return y;
  return null;
}

/**
 * El piso donde apoyar una figura que empieza en x: el punto más bajo del suelo bajo su base
 * (así no flota de ningún lado). Si debajo no hay suelo cerca (agua, el medio de un muelle),
 * queda el piso pedido.
 */
export function seatFloor(map: SolidMap, x: number, floor: number, base: readonly number[]): number {
  let best: number | null = null;
  for (const dx of base) {
    const s = surfaceNear(map, x + dx, floor);
    if (s !== null) best = best === null ? s : Math.max(best, s);
  }
  return best ?? floor;
}
