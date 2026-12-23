import type { Raster } from '../pixel/Raster';
import type { SheetSpec } from '../spritesheet';
import { ENEMY } from '../../entities/enemies/enemyConstants';

/**
 * Cuánto se hunde en el piso la base de los personajes y enemigos (px): la fila de abajo del
 * dibujo pisa el borde del suelo en vez de quedar justo encima, así se ven bien plantados.
 */
export const FOOT_SINK = 1;

/** Primera fila vacía debajo del dibujo (en filas del cuadro); -1 si el cuadro está vacío. */
export function rasterBottom(r: Raster): number {
  for (let y = r.height - 1; y >= 0; y--) for (let x = 0; x < r.width; x++) if (r.data[y * r.width + x]) return y + 1;
  return -1;
}

/**
 * Cuadros de enemigos que se dibujan apoyados, por prefijo del nombre, y la mitad del alto
 * de su caja: el piso queda en `centro + halfHeight + 1`.
 */
const FEET: readonly (readonly [string, number])[] = [
  ['vacuum', ENEMY.vacuum.halfHeight],
  ['rat_', ENEMY.rat.halfHeight],
  ['bag_', ENEMY.bag.halfHeight],
  ['skinny_', ENEMY.stray.halfHeight],
  ['chubby_', ENEMY.stray.halfHeight],
  ['thrower_', ENEMY.stray.halfHeight],
  ['sprinkler_', ENEMY.sprinkler.halfHeight],
  ['roach_crawl', ENEMY.roach.halfHeight],
  ['pigeon_perch', ENEMY.pigeon.halfHeight],
  ['pigeon_warn', ENEMY.pigeon.halfHeight],
];

/**
 * Cuánto mover hacia abajo (negativo: hacia arriba) cada cuadro apoyado para que la base
 * del dibujo toque el piso de la física, sin hundirse ni flotar.
 */
export function enemyFeetLift(sheet: SheetSpec): Map<string, number> {
  const out = new Map<string, number>();
  const density = sheet.density ?? 1;
  for (const f of sheet.frames) {
    const feet = FEET.find(([prefix]) => f.name.startsWith(prefix));
    if (!feet) continue;
    const bottom = rasterBottom(f.raster);
    if (bottom < 0) continue;
    const lift = feet[1] + 1 + FOOT_SINK - (bottom - sheet.originY) / density;
    if (lift !== 0) out.set(f.name, lift);
  }
  return out;
}

/**
 * Distancia (unidades del mundo) del origen de cada cuadro al borde de abajo del dibujo:
 * para pararlo sobre un piso en `f`, el origen va en `f - feet`.
 */
export function frameFeet(sheet: SheetSpec): Map<string, number> {
  const out = new Map<string, number>();
  const density = sheet.density ?? 1;
  for (const f of sheet.frames) {
    const bottom = rasterBottom(f.raster);
    if (bottom >= 0) out.set(f.name, (bottom - sheet.originY) / density);
  }
  return out;
}

/**
 * Punta de las patas de adelante de un cuadro mirando a la derecha: el píxel más adelante y
 * más abajo (adelante pesa el doble que abajo, así gana la pata y no la nariz).
 */
export function frontPaw(r: Raster): [number, number] | null {
  let best: [number, number] | null = null;
  let score = -Infinity;
  for (let y = 0; y < r.height; y++)
    for (let x = 0; x < r.width; x++) {
      if (!r.data[y * r.width + x]) continue;
      const k = x + 0.5 * y;
      if (k > score) {
        score = k;
        best = [x, y];
      }
    }
  return best;
}
