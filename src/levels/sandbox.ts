import { Layer } from '../physics/collision/types';
import { PHYS } from '../physics/constants';
import type { Level } from './Level';
import { LevelBuilder } from './LevelBuilder';

/**
 * Nivel de pruebas en grises (Fase 2): pendientes, loop, paredes, techo, pozo y medio tubo.
 * Las coordenadas están documentadas para usarlas en los tests.
 */
export const SANDBOX = {
  width: 4000,
  height: 1280,
  groundHigh: 800,
  groundLow: 1000,
  start: { x: 100, y: 800 - 1 - PHYS.standHeightRadius },
  wallBlock: { x0: 1040, x1: 1072, top: 752 },
  platforms: [
    { x0: 760, x1: 860, y: 720 },
    { x0: 900, x1: 1000, y: 650 },
  ],
  loop: { cx: 1900, cy: 872, rIn: 128, rOut: 152 },
  tunnel: { x0: 2300, x1: 2600, ceilingBottom: 936 },
  pit: { x0: 2650, x1: 2780 },
  halfPipe: { x0: 2900, x1: 3500, radius: 160, bottom: 1160 },
  /** Tramos tranquilos donde aparece la pelota de Alaska. */
  ballTriggers: [450, 3700],
} as const;

const TAN_22 = Math.tan((22.5 * Math.PI) / 180);

/** Altura de la superficie principal en x (null = pozo). */
export function sandboxSurface(x: number): number | null {
  const { groundHigh: hi, groundLow: lo, pit, halfPipe: hp } = SANDBOX;
  const slopeEnd = 1150 + 250;
  const slopeEndY = hi + 250 * TAN_22;
  if (x < 500) return hi;
  if (x < 700) return hi - 24 * Math.sin((Math.PI * (x - 500)) / 200);
  if (x < 1150) return hi;
  if (x < slopeEnd) return hi + (x - 1150) * TAN_22;
  if (x < slopeEnd + (lo - slopeEndY)) return slopeEndY + (x - slopeEnd);
  if (x >= pit.x0 && x < pit.x1) return null;
  if (x < hp.x0) return lo;
  const r = hp.radius;
  const leftC = hp.x0 + r;
  const rightC = hp.x1 - r;
  if (x < leftC) return lo + Math.sqrt(Math.max(0, r * r - (x - leftC) ** 2));
  if (x < rightC) return hp.bottom;
  if (x < hp.x1) return lo + Math.sqrt(Math.max(0, r * r - (x - rightC) ** 2));
  return lo;
}

export function buildSandboxLevel(): Level {
  const s = SANDBOX;
  const b = new LevelBuilder(s.width, s.height);

  b.columns(0, s.width, sandboxSurface);
  b.rect(s.wallBlock.x0, s.wallBlock.top, s.wallBlock.x1, s.groundHigh);
  for (const p of s.platforms) b.rect(p.x0, p.y, p.x1, p.y + 8, 'top');
  b.rect(s.tunnel.x0, s.tunnel.ceilingBottom - 56, s.tunnel.x1, s.tunnel.ceilingBottom);

  // Loop: mitad izquierda en la capa B, mitad derecha en la A. Lo que está bajo el suelo ya es sólido.
  const { cx, cy, rIn, rOut } = s.loop;
  b.ring(cx, cy, rIn, rOut, (x, y) => (y >= s.groundLow ? null : x < cx ? 'B' : 'A'));

  return {
    name: 'Sandbox',
    map: b.build(),
    start: { ...s.start },
    switchers: [
      // Antes del loop: siempre capa A.
      { x: cx - 200, top: cy - 40, bottom: s.groundLow, left: Layer.A, right: Layer.A },
      // Arriba del loop: yendo a la izquierda por el techo pasa a la B (mitad izquierda).
      { x: cx, top: cy - rOut - 40, bottom: cy, left: Layer.B, right: Layer.A },
      // Después del loop: saliendo a la derecha vuelve a la A; entrando de derecha a izquierda, B (loop al revés).
      { x: cx + 200, top: cy - 40, bottom: s.groundLow, left: Layer.B, right: Layer.A },
    ],
    bounds: { left: 0, top: 0, right: s.width, bottom: s.height },
    deathY: s.height + 64,
    ballTriggers: [...s.ballTriggers],
  };
}
