import { TILE_SIZE } from '../../config';

/** Máscara de un tile: TILE_SIZE×TILE_SIZE, 1 = sólido. Índice = y * TILE_SIZE + x. */
export type TileMask = Uint8Array;

export function emptyMask(): TileMask {
  return new Uint8Array(TILE_SIZE * TILE_SIZE);
}

/**
 * Construye una máscara a partir de un height array estilo clásico:
 * `heights[x]` = cantidad de píxeles sólidos de esa columna, medidos desde abajo
 * (o desde arriba si `fromTop`).
 */
export function maskFromHeights(heights: readonly number[], fromTop = false): TileMask {
  if (heights.length !== TILE_SIZE) throw new Error(`Se esperaban ${TILE_SIZE} alturas`);
  const mask = emptyMask();
  heights.forEach((h, x) => {
    const hh = Math.max(0, Math.min(TILE_SIZE, Math.round(h)));
    for (let i = 0; i < hh; i++) {
      const y = fromTop ? i : TILE_SIZE - 1 - i;
      mask[y * TILE_SIZE + x] = 1;
    }
  });
  return mask;
}

/** Height array (desde abajo) de cada columna: píxeles sólidos contiguos desde la base. */
export function heightsFromMask(mask: TileMask): number[] {
  const out: number[] = [];
  for (let x = 0; x < TILE_SIZE; x++) {
    let h = 0;
    for (let y = TILE_SIZE - 1; y >= 0 && mask[y * TILE_SIZE + x] === 1; y--) h++;
    out.push(h);
  }
  return out;
}

/** Width array (desde la izquierda) de cada fila: píxeles sólidos contiguos desde el borde izquierdo. */
export function widthsFromMask(mask: TileMask): number[] {
  const out: number[] = [];
  for (let y = 0; y < TILE_SIZE; y++) {
    let w = 0;
    for (let x = 0; x < TILE_SIZE && mask[y * TILE_SIZE + x] === 1; x++) w++;
    out.push(w);
  }
  return out;
}

export function maskKey(mask: TileMask): string {
  let s = '';
  for (let i = 0; i < mask.length; i += 8) {
    let byte = 0;
    for (let b = 0; b < 8; b++) byte = (byte << 1) | (mask[i + b] ?? 0);
    s += String.fromCharCode(byte + 32);
  }
  return s;
}

export function isEmptyMask(mask: TileMask): boolean {
  return mask.every((v) => v === 0);
}
