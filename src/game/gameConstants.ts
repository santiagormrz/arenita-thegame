/** Constantes de reglas de juego (vidas, daño, reaparición). Frames de 1/60 s. */
export const GAME = {
  startLives: 3,
  /** Cada tantas croquetas juntadas, una vida extra. */
  croquetasPerLife: 100,
  /** Invulnerable (titilando) después de recibir daño. */
  invulnerableFrames: 120,
  /** Frames desde que muere hasta que reaparece. */
  respawnDelay: 150,
  /** Frames que se muestra "fin del juego" antes de volver a empezar. */
  gameOverFrames: 180,
} as const;
