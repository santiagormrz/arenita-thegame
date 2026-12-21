import type { EnemySpec } from '../entities/enemies/types';
import type { ObjectSpec } from '../objects/specs';
import { Layer } from '../physics/collision/types';
import { PHYS } from '../physics/constants';
import type { Level } from './Level';
import { LevelBuilder } from './LevelBuilder';

/**
 * Nivel de pruebas en grises (Fase 2): pendientes, loop, paredes, techo, pozo y medio tubo.
 * Desde la Fase 5, después del medio tubo hay una zona de objetos (resortes, rampa, plataformas, pinches).
 * Las coordenadas están documentadas para usarlas en los tests.
 */
export const SANDBOX = {
  width: 6000,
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
  /** Repisa alta a la que se llega con la plataforma vertical. */
  ledge: { x0: 5320, x1: 5520, top: 840 },
  /** Tazones (x, piso). */
  bowls: [
    { x: 740, y: 800 },
    { x: 2200, y: 1000 },
    { x: 3920, y: 1000 },
    { x: 5700, y: 1000 },
  ],
} as const;

/** Croquetas en fila desde x0 cada `step` px, `count` en total, a la altura y. */
function row(x0: number, y: number, count: number, step = 24): ObjectSpec[] {
  return Array.from({ length: count }, (_, i) => ({ type: 'croqueta' as const, x: x0 + i * step, y }));
}

/** Croquetas siguiendo el piso, a `lift` px por encima de la superficie. */
function alongGround(x0: number, count: number, step: number, lift = 20): ObjectSpec[] {
  const out: ObjectSpec[] = [];
  for (let i = 0; i < count; i++) {
    const x = x0 + i * step;
    const y = sandboxSurface(x);
    if (y !== null) out.push({ type: 'croqueta', x, y: y - lift });
  }
  return out;
}

/** Croquetas en arco (parábola) de x0 a x1 con la cima `rise` px por encima de y. */
function arc(x0: number, x1: number, y: number, rise: number, count: number): ObjectSpec[] {
  return Array.from({ length: count }, (_, i) => {
    const t = count === 1 ? 0.5 : i / (count - 1);
    return { type: 'croqueta' as const, x: Math.round(x0 + (x1 - x0) * t), y: Math.round(y - rise * 4 * t * (1 - t)) };
  });
}

/** Objetos del sandbox. */
export function sandboxObjects(): ObjectSpec[] {
  const lo = SANDBOX.groundLow;
  const hi = SANDBOX.groundHigh;
  const L = SANDBOX.ledge;
  return [
    // Primer tramo: croquetas, un monitor y el primer tazón.
    ...row(180, hi - 20, 6),
    { type: 'monitor', x: 380, y: hi, kind: 'croquetas' },
    ...alongGround(520, 6, 32),
    ...row(790, 700, 3, 20),
    ...row(930, 630, 3, 20),
    // Túnel y pozo.
    ...row(2340, lo - 20, 8, 32),
    ...arc(2640, 2790, lo - 30, 60, 6),
    // Después del medio tubo: un monitor de cada tipo.
    { type: 'monitor', x: 3600, y: lo, kind: 'shield' },
    { type: 'monitor', x: 3660, y: lo, kind: 'shoes' },
    { type: 'monitor', x: 3720, y: lo, kind: 'invincible' },
    { type: 'monitor', x: 3780, y: lo, kind: 'life' },
    { type: 'monitor', x: 3840, y: lo, kind: 'croquetas' },
    // Resortes (amarillo y rojo) con croquetas arriba.
    { type: 'spring', x: 4080, y: lo, dir: 'up', strength: 'yellow' },
    ...Array.from({ length: 4 }, (_, i) => ({ type: 'croqueta' as const, x: 4080, y: lo - 100 - i * 40 })),
    { type: 'spring', x: 4200, y: lo, dir: 'up', strength: 'red' },
    ...Array.from({ length: 4 }, (_, i) => ({ type: 'croqueta' as const, x: 4200, y: lo - 300 - i * 40 })),
    // Pinches, acelerador y rampa lanzadora por encima de más pinches.
    { type: 'spikes', x: 4320, y: lo, width: 48 },
    { type: 'booster', x: 4480, y: lo, dir: 1 },
    { type: 'ramp', x: 4600, y: lo, width: 96, height: 32, dir: 1 },
    { type: 'spikes', x: 4720, y: lo, width: 96 },
    ...arc(4720, 5100, lo - 60, 100, 8),
    // Plataformas móviles y la repisa alta.
    { type: 'platform', x: 5000, y: lo - 80, width: 64, axis: 'x', amplitude: 80, period: 240 },
    { type: 'platform', x: 5250, y: lo - 100, width: 48, axis: 'y', amplitude: 70, period: 240 },
    ...row(L.x0 + 24, L.top - 20, 7, 24),
    // Resorte lateral contra la pared del final: te devuelve.
    { type: 'spring', x: 5960, y: lo, dir: 'left', strength: 'yellow' },
    ...SANDBOX.bowls.map((b) => ({ type: 'bowl' as const, x: b.x, y: b.y })),
  ];
}

/** Enemigos de la Fase 6: uno de cada tipo cerca del principio y algunos más adelante. */
export function sandboxEnemies(): EnemySpec[] {
  const lo = SANDBOX.groundLow;
  const hi = SANDBOX.groundHigh;
  return [
    { kind: 'vacuum', x: 260, y: hi - 7 },
    { kind: 'mosquito', x: 640, y: 720 },
    { kind: 'pigeon', x: 950, y: SANDBOX.platforms[1].y - 8 },
    { kind: 'vacuum', x: 2450, y: lo - 7 },
    { kind: 'fish', x: (SANDBOX.pit.x0 + SANDBOX.pit.x1) / 2, y: lo + 60 },
    { kind: 'mosquito', x: 3980, y: lo - 90 },
    { kind: 'pigeon', x: 4900, y: lo - 160 },
    { kind: 'vacuum', x: 5200, y: lo - 7 },
  ];
}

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
  b.rect(s.ledge.x0, s.ledge.top, s.ledge.x1, s.groundLow);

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
    objects: sandboxObjects(),
    enemies: sandboxEnemies(),
    water: [],
  };
}
