/** Constantes del evento "pelota" de Alaska (GDD §4.1). Ajustables sin tocar la lógica. */
export const BALL = {
  /** Cuánto juega con la pelota (incluye correr a buscarla). */
  playFrames: 300,
  /** Duración de la sorpresa ("¡!") antes de volver. */
  surpriseFrames: 40,
  /** Velocidad horizontal de la pelota (px/frame). */
  speed: 2.5,
  /** Velocidad vertical del rebote inicial y de cada revoleo (px/frame). */
  bounceSpeed: 4,
  gravity: 0.21875,
  /** Fracción de velocidad vertical que conserva en cada pique. */
  restitution: 0.75,
  /** Debajo de esta velocidad vertical deja de picar y rueda. */
  minBounceSpeed: 0.8,
  /** Frenado al rodar por el piso (px/frame²). */
  rollFriction: 0.01,
  radius: 4,
  /** A esta distancia Alaska la alcanza y la revolea. */
  reachDistance: 12,
  /** Espera entre revoleos. */
  tossCooldown: 30,
  /** Máximo de eventos por acto y separación mínima entre eventos. */
  maxPerAct: 2,
  minSeparationFrames: 1800,
  /** Bonus: la pelota elimina enemigos al rebotar (se conecta en la Fase 6). */
  killsEnemies: true,
} as const;
