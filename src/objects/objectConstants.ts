/** Constantes de los objetos del nivel (px y frames de 1/60 s). Ajustables sin tocar la lógica. */
export const OBJ = {
  /** Hitbox de contacto de un personaje con objetos: ±halfW en x, ±(heightRadius − inset) en y. */
  touchHalfWidth: 8,
  touchHeightInset: 3,

  croqueta: {
    /** Radio de la hitbox de una croqueta. */
    radius: 6,
  },

  /** Croquetas desparramadas al recibir daño. */
  scatter: {
    max: 32,
    /** Las primeras 16 salen a esta velocidad, las otras a la mitad. */
    speed: 4,
    innerCount: 16,
    startAngle: 101.25,
    angleStep: 22.5,
    gravity: 0.09375,
    /** Al rebotar en el piso conserva esta fracción de la velocidad vertical. */
    bounce: 0.75,
    /** Frames que duran en pantalla y desde cuándo titilan. */
    lifetime: 256,
    blinkFrom: 192,
    /** No se pueden juntar en los primeros frames (si no, se recuperan solas). */
    pickupDelay: 64,
    radius: 4,
  },

  monitor: {
    halfWidth: 13,
    halfHeight: 14,
    croquetas: 10,
    score: 10,
    /** Pantuflas veloces e invencibilidad (frames). */
    shoesFrames: 1200,
    invincibleFrames: 1200,
    /** El ícono sube durante estos frames al romperse (solo visual). */
    iconRiseFrames: 32,
  },

  spring: {
    /** Resorte hacia arriba: 28×16. Lateral: 16×28. */
    long: 14,
    short: 8,
    /** Fuerza (px/frame) del amarillo y del rojo. */
    yellow: 10,
    red: 16,
    /** Control bloqueado tras un resorte lateral. */
    sideLockFrames: 16,
    /** Frames que se ve comprimido al usarse. */
    animFrames: 12,
  },

  booster: {
    halfWidth: 16,
    height: 8,
    speed: 16,
  },

  ramp: {
    /** Velocidad mínima (|gsp|) para salir lanzada al pasar el borde. */
    minSpeed: 4,
    /** Velocidad horizontal mínima y vertical del lanzamiento. */
    launchX: 8,
    launchY: 7,
  },

  platform: {
    thickness: 8,
  },

  spikes: {
    height: 16,
  },

  bowl: {
    /** Zona de activación: ±halfWidth en x y desde el piso hasta `height` arriba. */
    halfWidth: 12,
    height: 64,
    /** Frames de la animación de llenado. */
    fillFrames: 48,
    /** Comer: a esta distancia en x de un tazón activado, quieta y sin input durante `eatDelay`. */
    eatDistance: 28,
    eatDelay: 60,
    /** Al reaparecer queda a esta distancia en x del tazón (detrás, para no taparlo). */
    respawnOffset: -20,
  },
  camalote: {
    thickness: 6,
    /** Cuánto se hunde con alguien encima y a qué velocidad (px/frame). */
    sink: 5,
    sinkSpeed: 0.5,
    /** Vaivén sobre el agua: amplitud (px) y período (frames). */
    bob: 1,
    bobPeriod: 120,
  },
  bridge: {
    /** Ancho de cada tablón y grosor (px). */
    plank: 16,
    thickness: 6,
    /** Cuánto cede el tablón pisado (los vecinos, la mitad) y a qué velocidad (px/frame). */
    sag: 3,
    sagSpeed: 0.5,
    /** Frames que tiembla antes de caerse; caída (px/frame²) y velocidad máxima. */
    fallDelay: 22,
    gravity: 0.3,
    maxFall: 8,
    /** Frames que se lo ve caer y después de cuántos vuelve. */
    fallFrames: 60,
    respawnFrames: 300,
  },
  bubbles: {
    /** Cada tanto larga una burbujita (adorno). */
    smallEvery: 40,
    /** Cada tanto larga una burbuja grande. */
    bigEvery: 300,
    riseSpeed: 0.5,
  },
  tube: {
    /** Adentro de un tubo se rueda sí o sí, por lo menos a esta velocidad (px/frame). */
    minSpeed: 6,
  },
  car: {
    /** Medio ancho y alto del auto (px). */
    halfWidth: 20,
    height: 18,
    speed: 7,
    /** Frames entre autos, y cuántos antes se prenden las luces y suena la bocina (aviso). */
    period: 220,
    warn: 70,
  },
  leak: {
    /** Medio ancho del chorro (px). */
    halfWidth: 7,
    /** Frames que gotea (aviso) y que larga el chorro. */
    drip: 110,
    gush: 80,
    /** En el chorro: frena en el piso y empuja hacia abajo en el aire. */
    drag: 0.9,
    push: 0.5,
    airDrag: 0.94,
  },
  zipline: {
    /** Caja del manillar: medio ancho, medio alto y cuánto abajo del cable está su centro. */
    grabHalfWidth: 8,
    grabHalfHeight: 10,
    grabDrop: 10,
    /** Las patas quedan colgando esto abajo del cable (hasta la parte de arriba del cuerpo). */
    hangDrop: 4,
    /** Velocidad mínima al agarrarlo, aceleración propia, la de la pendiente y la máxima (px/frame). */
    startSpeed: 2,
    accel: 0.04,
    gravity: 0.2,
    maxSpeed: 9,
    /** Saltito al llegar a la punta baja. */
    endHop: 3,
    /** El manillar espera y vuelve solo a la punta alta. */
    returnDelay: 40,
    returnSpeed: 3,
  },
  tile: {
    /** Ancho de la baldosa floja (px). */
    width: 16,
    /** Al pisarla salpica y frena: la velocidad se multiplica por esto (una vez). */
    drag: 0.55,
    /** Frames que dura la salpicadura (dibujo) y que tarda en volver a salpicar sin nadie encima. */
    splash: 24,
    rearm: 20,
  },
  crosswalk: {
    /** Frames de cada luz: verde (se cruza), titila (aviso) y rojo (pasan autos). */
    walk: 150,
    blink: 60,
    traffic: 200,
    /** Autos en rojo: velocidad, separación entre autos y caja (como los del Túnel). */
    speed: 5,
    gap: 120,
  },
  awning: {
    /** Toldo: alto de la tela (px) y velocidad con la que tira hacia arriba. */
    thickness: 6,
    power: 9,
    /** Frames que queda hundido (dibujo). */
    animFrames: 14,
  },
  cart: {
    /** Carrito de súper: medio ancho, alto de la canasta (lo que se pisa) y velocidad. */
    halfWidth: 16,
    height: 22,
    speed: 1.4,
    /** Frames que se queda quieto en cada punta. */
    pause: 40,
  },
} as const;
