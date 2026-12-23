/** Efectos de pantalla: sacudidas (px, frames) y polvo (px, frames, px/frame). */
export const SHAKE = {
  /** Cuánto y cuánto tiempo se sacude con cada cosa. */
  hurt: { power: 2, frames: 10 },
  death: { power: 3, frames: 18 },
  bossHit: { power: 3, frames: 14 },
  bossBlast: { power: 5, frames: 26 },
  bossDefeated: { power: 4, frames: 34 },
  /** Nunca más que esto, aunque se sumen varias. */
  maxPower: 6,
} as const;

export const DUST = {
  /** Velocidad de caída mínima (px/frame) para levantar polvo al aterrizar. */
  landSpeed: 3.5,
  landPuffs: 4,
  /** Cada cuántos frames sale una nube al frenar derrapando o cargando el spin dash. */
  skidEvery: 4,
  spindashEvery: 3,
  life: 26,
  /** Tamaño de la nube al nacer y al final (radio, px). */
  startRadius: 2,
  endRadius: 5,
  /** Ángulo del piso (grados) hasta el que hay polvo: en paredes y techos no. */
  maxFloorAngle: 40,
  /** Como mucho estas nubes a la vez. */
  max: 48,
} as const;
