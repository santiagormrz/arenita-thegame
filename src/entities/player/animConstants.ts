/** Constantes del animador de Arenita (en frames de 1/60 s y px/frame). */
export const ANIM = {
  /** Debajo de esta velocidad de suelo camina; arriba trota. */
  walkMaxSpeed: 4,
  /** Debajo de esta velocidad trota; arriba corre a fondo. */
  runMaxSpeed: 9,
  /** Velocidad mínima con la que gira la bola en el aire. */
  airBallMinSpeed: 4,
  /** Paso de rotación visual del sprite (grados): estilo 16 bits, sin rotación suave. */
  rotationStep: 45,
  /** Por debajo de este ángulo (desde el piso) el sprite no rota. */
  rotationDeadZone: 23,
  /** Quieta este tiempo → se echa. */
  lieAfter: 240,
  /** … → bosteza. */
  yawnAfter: 420,
  /** … → se duerme. */
  sleepAfter: 600,
} as const;
