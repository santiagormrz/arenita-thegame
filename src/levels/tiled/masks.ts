import { TILE_SIZE } from '../../config';
import { emptyMask, type TileMask } from '../../physics/collision/heightMask';
import { FLIP_D, FLIP_H, FLIP_V } from './format';

/**
 * Máscara de colisión ↔ texto: 16 filas de 4 dígitos hex (16 bits, el bit alto es el píxel de
 * la izquierda). Así cada tile del tileset `colision` guarda su forma exacta en una propiedad.
 */
export function encodeMask(mask: TileMask): string {
  let out = '';
  for (let y = 0; y < TILE_SIZE; y++) {
    let row = 0;
    for (let x = 0; x < TILE_SIZE; x++) row = (row << 1) | (mask[y * TILE_SIZE + x] ? 1 : 0);
    out += row.toString(16).padStart(4, '0');
  }
  return out;
}

export function decodeMask(text: string): TileMask {
  if (!/^[0-9a-fA-F]{64}$/.test(text)) throw new Error(`Máscara inválida: "${text}"`);
  const mask = emptyMask();
  for (let y = 0; y < TILE_SIZE; y++) {
    const row = parseInt(text.slice(y * 4, y * 4 + 4), 16);
    for (let x = 0; x < TILE_SIZE; x++) if (row & (1 << (TILE_SIZE - 1 - x))) mask[y * TILE_SIZE + x] = 1;
  }
  return mask;
}

/** Aplica los espejados de un GID de Tiled (diagonal primero, después horizontal y vertical). */
export function transformMask(mask: TileMask, flags: number): TileMask {
  if (!(flags & (FLIP_H | FLIP_V | FLIP_D))) return mask;
  const out = emptyMask();
  const n = TILE_SIZE - 1;
  for (let y = 0; y < TILE_SIZE; y++) {
    for (let x = 0; x < TILE_SIZE; x++) {
      // Píxel de destino (x, y) ← origen: deshacer en orden inverso.
      let sx = flags & FLIP_H ? n - x : x;
      let sy = flags & FLIP_V ? n - y : y;
      if (flags & FLIP_D) [sx, sy] = [sy, sx];
      out[y * TILE_SIZE + x] = mask[sy * TILE_SIZE + sx] ?? 0;
    }
  }
  return out;
}

/** Unión de máscaras. */
export function unionMask(a: TileMask, b: TileMask): TileMask {
  const out = emptyMask();
  for (let i = 0; i < out.length; i++) out[i] = (a[i] ?? 0) | (b[i] ?? 0);
  return out;
}
