import { PHYS } from '../constants';
import type { PlayerBody } from './PlayerBody';

/** Zona de agua: rectángulo cuya parte de arriba (`top`) es la superficie. */
export interface WaterZone {
  x0: number;
  x1: number;
  top: number;
  bottom: number;
}

/** El centro (x, y) está dentro de alguna zona de agua. */
export function inWater(zones: readonly WaterZone[], x: number, y: number): boolean {
  return zones.some((z) => x >= z.x0 && x < z.x1 && y > z.top && y < z.bottom);
}

/** Superficie del agua en x (la de más arriba), o null. */
export function waterSurfaceAt(zones: readonly WaterZone[], x: number): number | null {
  let best: number | null = null;
  for (const z of zones) if (x >= z.x0 && x < z.x1 && (best === null || z.top < best)) best = z.top;
  return best;
}

export type WaterTransition = 'enter' | 'exit' | null;

/**
 * Actualiza `p.underwater` según su centro. Al entrar, frena (xsp a la mitad, ysp a un cuarto);
 * al salir subiendo, sale disparada (ysp × 2), como el clásico. Llamar después de cada paso físico.
 */
export function updateWater(p: PlayerBody, zones: readonly WaterZone[]): WaterTransition {
  if (p.dead) return null;
  const now = inWater(zones, p.x, p.y);
  if (now === p.underwater) return null;
  p.underwater = now;
  if (now) {
    p.xsp *= PHYS.waterEntryXFactor;
    p.ysp *= PHYS.waterEntryYFactor;
    if (p.grounded) p.gsp *= PHYS.waterEntryXFactor;
    return 'enter';
  }
  if (!p.grounded && p.ysp < 0) p.ysp = Math.max(-PHYS.maxFallSpeed, p.ysp * PHYS.waterExitYFactor);
  return 'exit';
}
