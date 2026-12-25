/**
 * Sombra de contacto: una elipse oscura en el piso, debajo de cada personaje o enemigo. Planta a
 * los personajes en el suelo y, en el aire, muestra a qué altura van (se achica y se aclara). Puro.
 */

export const SHADOW = {
  /** Más alto que esto sobre el piso (px), no hay sombra. */
  maxDrop: 64,
  /** Alfa de la sombra apoyada. */
  alpha: 0.42,
  /** Tamaño de la sombra a la altura máxima, respecto de la apoyada. */
  minScale: 0.4,
  /** Alto de la elipse respecto del ancho. */
  squash: 0.3,
  /** Ancho de la sombra respecto del medio ancho del cuerpo. */
  widthScale: 1.15,
  /** En el piso, sobre una pendiente más empinada que esto (grados) no se dibuja (paredes, loops). */
  maxSlope: 40,
} as const;

export interface ShadowShape {
  /** Medio ancho y medio alto de la elipse (px). */
  rx: number;
  ry: number;
  alpha: number;
}

/** Primera fila sólida debajo de `y` (hasta `max` px), o null si no hay piso cerca. */
export function groundBelow(solid: (x: number, y: number) => boolean, x: number, y: number, max: number = SHADOW.maxDrop): number | null {
  for (let d = 0; d <= max; d++) if (solid(x, y + d)) return y + d;
  return null;
}

/** Forma de la sombra a `drop` px sobre el piso, para un cuerpo de medio ancho `halfWidth`. */
export function contactShadow(drop: number, halfWidth: number): ShadowShape | null {
  if (drop < 0 || drop > SHADOW.maxDrop) return null;
  const t = drop / SHADOW.maxDrop;
  const scale = 1 - (1 - SHADOW.minScale) * t;
  const rx = Math.max(2, halfWidth * SHADOW.widthScale * scale);
  return { rx, ry: Math.max(1, rx * SHADOW.squash), alpha: SHADOW.alpha * (1 - t) };
}

/** ¿Está en una pendiente tan empinada (pared, techo, loop) que la sombra no tiene sentido? */
export function tooSteep(angleDeg: number): boolean {
  const a = ((angleDeg % 360) + 360) % 360;
  return a > SHADOW.maxSlope && a < 360 - SHADOW.maxSlope;
}
