/** Constantes del animador de Arenita (en frames de 1/60 s, px/frame y grados). */
export const ANIM = {
  /** Debajo de esta velocidad de suelo camina; arriba trota. */
  walkMaxSpeed: 4,
  /** Debajo de esta velocidad trota; arriba corre a fondo. */
  runMaxSpeed: 9,
  /** Velocidad mínima con la que gira la bola en el aire. */
  airBallMinSpeed: 4,
  /** En el salto: subiendo más rápido que esto → impulso; bajando más rápido → caída; si no, punto alto. */
  jumpApexSpeed: 1.5,
  /** Fracción del desvío angular que el sprite corrige por paso (suaviza el ruido del ángulo medido). */
  rotationSmoothing: 0.5,
  /** Por debajo de este ángulo (desde el piso) el sprite queda derecho. */
  rotationDeadZone: 3,
  /** Quieta este tiempo → se echa. */
  lieAfter: 240,
  /** … → bosteza. */
  yawnAfter: 420,
  /** … → se duerme. */
  sleepAfter: 600,
} as const;
