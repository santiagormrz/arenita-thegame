/** Etapa especial del globo: constantes (px, frames, px/frame). */
export const BALLOON = {
  /** Cuántos ovillos hay (una etapa por ovillo). */
  ovillos: 7,
  /** Croquetas al llegar a Santi para entrar a la etapa especial. */
  entryCroquetas: 50,
  /** Largo del recorrido y velocidad a la que avanza solo. */
  courseLength: 5600,
  scrollSpeed: 1.6,
  /** Dónde arranca el globo en la pantalla y entre qué x de pantalla se puede mover. */
  startScreenX: 110,
  minScreenX: 40,
  maxScreenX: 330,
  /** Alto permitido para el centro del globo (y del mundo = y de pantalla). */
  minY: 36,
  maxY: 168,
  startY: 120,
  /** Movimiento: el quemador sube, sin él baja despacio; los costados aceleran. */
  gravity: 0.045,
  lift: 0.11,
  sink: 0.08,
  maxRise: 1.9,
  maxFall: 2.2,
  accelX: 0.14,
  frictionX: 0.06,
  maxVX: 2.2,
  /** Caja del globo respecto del centro de la tela: tela arriba, canasta abajo. */
  halfWidth: 26,
  top: 30,
  bottom: 68,
  /** Radio para agarrar una croqueta (alrededor de la caja). */
  pickRadius: 6,
  /** Golpe: croquetas que se pierden, empujón hacia abajo e invulnerable. */
  hurtLoss: 10,
  hurtPush: 2.2,
  hurtFrames: 90,
  /** Antes de largar y al final (frames). */
  introFrames: 90,
  /** El ovillo viene volando hasta el globo, y el cartel se queda un rato. */
  ovilloFrames: 100,
  resultFrames: 200,
  /** Cuota de croquetas: esta parte del total del recorrido, más un poco por cada ovillo ya ganado. */
  quotaBase: 0.5,
  quotaStep: 0.03,
  /** Pájaros (vuelan hacia la izquierda, ondulando) y nubes de tormenta (quietas, con rayo). */
  bird: { halfWidth: 9, halfHeight: 6, speed: 1.1, wave: 10, wavePeriod: 90 },
  cloud: { halfWidth: 26, halfHeight: 12 },
} as const;
