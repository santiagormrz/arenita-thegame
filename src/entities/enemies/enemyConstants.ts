/** Constantes de enemigos (px y frames de 1/60 s). Ajustables sin tocar la lógica. */
export const ENEMY = {
  /** Fuera de la cámara más este margen, los enemigos no se mueven ni chocan (culling). */
  activeMargin: 96,
  /** Puntos del combo encadenado sin tocar el piso: el último se repite. */
  chainPoints: [100, 200, 500, 1000],
  /** Puntos cuando los elimina Alaska o la pelota. */
  helperPoints: 100,
  /** Ladrido de Alaska: aturde a los enemigos débiles este tiempo. */
  stunFrames: 150,
  /** Al rebotar contra un enemigo subiendo, se frena esto (px/frame). */
  bumpUpSlowdown: 1,
  /** Alaska, tras chocar a un enemigo, no vuelve a chocar por este tiempo. */
  companionHitCooldown: 60,

  vacuum: {
    halfWidth: 11,
    halfHeight: 6,
    speed: 0.5,
    /** Recorrido de la patrulla a cada lado de donde arranca. */
    patrol: 80,
    /** Pausa al dar la vuelta (telegrafía el giro). */
    turnPause: 30,
  },
  mosquito: {
    halfWidth: 7,
    halfHeight: 6,
    /** Empieza a perseguir a Arenita a esta distancia. */
    sight: 128,
    /** No se aleja de su lugar más que esto. */
    leash: 200,
    speed: 0.75,
    /** Zigzag vertical: amplitud (px/frame) y frecuencia (rad/frame). */
    zigzag: 1.2,
    zigzagRate: 0.15,
    hoverAmplitude: 6,
  },
  fish: {
    halfWidth: 7,
    halfHeight: 10,
    jumpSpeed: 10,
    gravity: 0.21875,
    /** Frames escondido entre saltos. */
    wait: 110,
  },
  pigeon: {
    halfWidth: 9,
    halfHeight: 7,
    /** Se tira en picada si Arenita pasa abajo, a esta distancia horizontal. */
    sight: 112,
    /** Frames que se esponja y avisa antes de tirarse. */
    telegraph: 36,
    diveSpeed: 3,
    /** Después de la picada se va volando así. */
    leaveSpeedX: 2,
    leaveSpeedY: 1.5,
    /** Se pierde de vista después de tantos frames yéndose. */
    leaveFrames: 150,
  },
  rat: {
    halfWidth: 10,
    halfHeight: 6,
    /** Sale corriendo si Arenita está a esta distancia (y más o menos a su altura). */
    sight: 150,
    sightHeight: 64,
    speed: 2.25,
    /** Se pasa de largo esto antes de frenar; no se aleja de su lugar más que la correa. */
    overshoot: 40,
    leash: 220,
    /** Derrape (aviso) antes de dar media vuelta. */
    skidFrames: 24,
    skidSpeed: 1.5,
  },
  roach: {
    /** Medio largo y medio alto (en el piso; en las paredes se da vuelta). */
    halfLength: 8,
    halfHeight: 5,
    speed: 0.9,
    /** Cerca de Arenita corre más rápido. */
    scurrySpeed: 2.2,
    scurryRange: 80,
    /** Busca la superficie más cercana a esta distancia al aparecer. */
    reach: 24,
    /** No se aleja de su lugar más que esto. */
    leash: 160,
    /** Las del techo se dejan caer si Arenita pasa abajo (distancia en x y alto máximo). */
    dropRange: 18,
    dropDepth: 200,
    gravity: 0.25,
    maxFall: 6,
  },
  /** Gatos secuaces de la banda (Techos y Vicoer). */
  stray: {
    halfWidth: 10,
    halfHeight: 9,
    /** Ven a Arenita a esta distancia (y más o menos a su altura). */
    sight: 170,
    sightHeight: 60,
    /** No se alejan de su lugar más que esto. */
    leash: 180,
    /** El Flaco: patrulla y, si la ve, corre hacia ella. */
    skinnyWalk: 1.4,
    skinnyRun: 3.2,
    /** El Gordo: se agazapa (aviso), embiste derecho y queda cansado. */
    crouch: 36,
    chargeSpeed: 3.8,
    chargeFrames: 70,
    rest: 60,
    walkBack: 1,
    /** El Tirador: se sienta arriba y tira latas en arco (cada cuánto, impulso, gravedad). */
    throwEvery: 100,
    throwerSightBelow: 180,
    windUp: 24,
    canVy: -4.2,
    canGravity: 0.2,
    canMaxVx: 3,
    canHalfSize: 5,
  },
  sprinkler: {
    halfWidth: 9,
    halfHeight: 8,
    /** Se despierta si Arenita está a esta distancia (horizontal) y altura. */
    sight: 170,
    sightHeight: 90,
    /** Sube (aviso), riega y descansa (frames). */
    rise: 30,
    rest: 70,
    /** Chorros por ráfaga y cada cuántos frames sale uno. */
    burst: 4,
    every: 9,
    /** Gotas: velocidad hacia arriba, gravedad, velocidad horizontal máxima y abanico (px/frame). */
    dropVy: -4.2,
    dropGravity: 0.2,
    dropMaxVx: 3.2,
    spread: 0.6,
  },
  bag: {
    halfWidth: 9,
    halfHeight: 9,
    /** Se prepara a saltar si Arenita está a esta distancia (y más o menos a su altura). */
    sight: 140,
    sightHeight: 80,
    /** Aviso (se achata) y descanso después de caer (frames). */
    crouch: 20,
    rest: 34,
    /** Salto: velocidad hacia Arenita, impulso hacia arriba y gravedad. */
    hopX: 1.8,
    hopY: 4.6,
    gravity: 0.25,
    /** No se aleja de su lugar más que esto. */
    leash: 200,
  },
  cicada: {
    halfWidth: 8,
    halfHeight: 8,
    /** Empieza a vibrar si Arenita está a esta distancia. */
    sight: 120,
    /** Frames que vibra antes del chirrido (aviso). */
    telegraph: 45,
    /** La onda crece de waveMin a waveMax px durante el chirrido. */
    chirpFrames: 36,
    waveMin: 10,
    waveMax: 64,
    /** Descanso después de chirriar. */
    rest: 120,
    /** Frames que Arenita queda mareada (sin control) si la toca la onda. */
    dazeFrames: 50,
  },

  critter: {
    lifetime: 240,
    speed: 1,
    rise: 0.7,
    /** Gato de la banda que huye. */
    fleeSpeed: 4,
    fleeLifetime: 70,
  },
  popup: {
    lifetime: 48,
    rise: 0.5,
  },
  poof: {
    lifetime: 18,
  },
} as const;
