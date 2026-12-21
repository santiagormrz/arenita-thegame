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

/** Cronómetro y tabla de puntaje al final del acto. */
export const TALLY = {
  /** Límite por acto: 10 minutos (al llegar, muere). */
  timeLimitFrames: 10 * 60 * 60,
  /** El reloj titila en rojo en el último minuto. */
  timeWarnFrames: 9 * 60 * 60,
  /** Bonus de tiempo según los segundos que tardó (hasta ese tope, ese bonus). */
  timeBonus: [
    { upTo: 30, bonus: 50000 },
    { upTo: 45, bonus: 10000 },
    { upTo: 60, bonus: 5000 },
    { upTo: 90, bonus: 4000 },
    { upTo: 120, bonus: 3000 },
    { upTo: 180, bonus: 2000 },
    { upTo: 240, bonus: 1000 },
    { upTo: 300, bonus: 500 },
  ],
  /** Puntos por cada croqueta que tenga al llegar. */
  croquetaBonus: 100,
  /** Velocidad con que se cuentan los bonus en la tabla (puntos por frame). */
  countPerFrame: 100,
} as const;
