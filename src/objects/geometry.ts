import type { PlayerBody } from '../physics/player/PlayerBody';
import { OBJ } from './objectConstants';

/** Rectángulo en píxeles: [x0, x1) × [y0, y1). */
export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export function box(cx: number, cy: number, halfW: number, halfH: number): Box {
  return { x0: cx - halfW, y0: cy - halfH, x1: cx + halfW, y1: cy + halfH };
}

export function overlaps(a: Box, b: Box): boolean {
  return a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
}

export function contains(b: Box, x: number, y: number): boolean {
  return x >= b.x0 && x < b.x1 && y >= b.y0 && y < b.y1;
}

/** Hitbox de contacto de un personaje con objetos. */
export function touchBox(p: Pick<PlayerBody, 'x' | 'y' | 'heightRadius'>): Box {
  return box(p.x, p.y, OBJ.touchHalfWidth, p.heightRadius - OBJ.touchHeightInset);
}

/**
 * ¿La caja de medio tamaño (halfW, halfH), moviéndose en línea recta de (x0, y0) a (x1, y1),
 * toca `target` en algún momento? Barrido: a velocidad máxima no se saltea nada.
 */
export function sweptOverlaps(
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  halfW: number,
  halfH: number,
  target: Box,
): boolean {
  // Segmento contra la caja agrandada (método de las franjas).
  const ex = { x0: target.x0 - halfW, y0: target.y0 - halfH, x1: target.x1 + halfW, y1: target.y1 + halfH };
  let tMin = 0;
  let tMax = 1;
  for (const [p, d, lo, hi] of [
    [x0, x1 - x0, ex.x0, ex.x1],
    [y0, y1 - y0, ex.y0, ex.y1],
  ] as const) {
    if (d === 0) {
      if (p < lo || p >= hi) return false;
      continue;
    }
    let a = (lo - p) / d;
    let b = (hi - p) / d;
    if (a > b) [a, b] = [b, a];
    tMin = Math.max(tMin, a);
    tMax = Math.min(tMax, b);
    if (tMin > tMax) return false;
  }
  return true;
}

/** Parada (en el piso) sobre una superficie plana con borde superior en `top` entre x0 y x1. */
export function standingOn(p: PlayerBody, x0: number, x1: number, top: number): boolean {
  if (!p.grounded || p.dead) return false;
  const feet = p.y + p.heightRadius + 1;
  return Math.abs(feet - top) < 2 && p.x + p.widthRadius >= x0 && p.x - p.widthRadius < x1;
}
