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

/** La carrera contra El Jefe de la banda (frames y px). */
export const RACE = {
  /** Si le saca más que esto a Arenita, afloja (así se le puede ganar corriendo bien). */
  leadMax: 200,
  /** Al aflojar frena mientras vaya más rápido que esto. */
  brakeAbove: 1,
  /** Salta si se traba este tiempo o si hay un pozo a esta distancia adelante. */
  stuckFrames: 10,
  /** Al largar no cuenta como trabado (arranca despacio). */
  stuckGrace: 40,
  pitLookAhead: 40,
  jumpHold: 40,
  /** Si se cae a un pozo, vuelve al último lugar firme después de esto. */
  respawnDelay: 60,
  /** Cartelito de burla al ganar (frames). */
  tauntFrames: 240,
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
  /** Ganarle la carrera a El Jefe (Techos, acto 1). */
  raceBonus: 10000,
  /** Velocidad con que se cuentan los bonus en la tabla (puntos por frame). */
  countPerFrame: 100,
} as const;
