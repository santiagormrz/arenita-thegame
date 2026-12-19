/** Utilidades de ángulos en grados (antihorario, 0 = piso). */

const DEG = Math.PI / 180;

export function normalizeAngle(a: number): number {
  const r = a % 360;
  return r < 0 ? r + 360 : r + 0; // + 0 convierte -0 en 0
}

export function sinDeg(a: number): number {
  return Math.sin(a * DEG);
}

export function cosDeg(a: number): number {
  return Math.cos(a * DEG);
}

/** Diferencia más corta b - a en (-180, 180]. */
export function angleDelta(a: number, b: number): number {
  let d = normalizeAngle(b - a);
  if (d > 180) d -= 360;
  return d;
}

/** Modos de colisión según el ángulo del suelo. */
export const Mode = { Floor: 0, RightWall: 1, Ceiling: 2, LeftWall: 3 } as const;
export type Mode = (typeof Mode)[keyof typeof Mode];

export function modeFromAngle(angle: number): Mode {
  const a = normalizeAngle(angle);
  if (a <= 45 || a >= 315) return Mode.Floor;
  if (a < 135) return Mode.RightWall;
  if (a <= 225) return Mode.Ceiling;
  return Mode.LeftWall;
}

/** Ángulo cardinal (0/90/180/270) del modo. */
export function modeAngle(mode: Mode): number {
  return mode * 90;
}

export interface Vec {
  x: number;
  y: number;
}

/** Vector "abajo" (hacia la superficie) de cada modo, en coordenadas de pantalla. */
export const MODE_DOWN: readonly Vec[] = [
  { x: 0, y: 1 },
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: -1, y: 0 },
];

/** Vector "adelante" (ground speed positiva) de cada modo. */
export const MODE_FORWARD: readonly Vec[] = [
  { x: 1, y: 0 },
  { x: 0, y: -1 },
  { x: -1, y: 0 },
  { x: 0, y: 1 },
];

/** Dirección de movimiento predominante en el aire. */
export type MotionQuadrant = 'right' | 'up' | 'left' | 'down';

export function motionQuadrant(xsp: number, ysp: number): MotionQuadrant {
  if (xsp === 0 && ysp === 0) return 'down';
  const a = normalizeAngle(Math.atan2(-ysp, xsp) / DEG);
  if (a <= 45 || a > 315) return 'right';
  if (a <= 135) return 'up';
  if (a <= 225) return 'left';
  return 'down';
}
