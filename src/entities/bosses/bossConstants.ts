/** Constantes de los jefes (px y frames). */
export const BOSS = {
  /** Golpes para vencer a un jefe. */
  hp: 8,
  /** Frames sin poder recibir otro golpe (titila). */
  invulnerableFrames: 60,
  /** Puntos por vencerlo. */
  points: 1000,
  /** Alaska puede golpear al jefe, pero espera esto entre golpes suyos. */
  companionHitCooldown: 90,
  /** Rebote de Arenita al pegarle: velocidad mínima hacia atrás y hacia arriba. */
  bounceX: 3,
  bounceY: 4.5,
  /** Margen de los costados de la arena: nadie sale de ahí mientras dura la pelea. */
  wallMargin: 10,
  /** Al entrar a la arena la cámara avanza sola hasta encuadrarla (px/frame). */
  cameraPan: 2,
  /** Duración de la explosión al ser vencido y de la huida. */
  defeatFrames: 150,
  escapeFrames: 120,
  /** Puntitos de explosión: cada cuántos frames. */
  blastEvery: 8,
} as const;

/** La Aspiradora en lancha con arpón (jefe de la Costanera). */
export const HARPOON_BOAT = {
  /** Muelles a cada lado del canal (px). */
  pierWidth: 104,
  /** Medio ancho y alto del casco; el casco toca el agua en su base. */
  hullHalfWidth: 36,
  hullHeight: 14,
  /** Cuánto se hunde el casco bajo la superficie. */
  draft: 6,
  /** La Aspiradora arriba del casco: medio ancho, medio alto. */
  pilotHalfWidth: 17,
  pilotHalfHeight: 12,
  /** Velocidad de crucero, al principio y con la vida al mínimo (px/frame). */
  cruiseSpeed: 0.9,
  cruiseSpeedMax: 1.8,
  /** Entrada desde fuera de la pantalla. */
  introSpeed: 1.4,
  /** Aviso antes del disparo (frames), al principio y al final. */
  aimFrames: 56,
  aimFramesMin: 30,
  /** Arpón: velocidad de ida y de vuelta, medio tamaño, frames clavado. */
  harpoonSpeed: 3.6,
  harpoonSpeedMax: 5.2,
  harpoonReturnSpeed: 5,
  harpoonHalfWidth: 9,
  harpoonHalfHeight: 3,
  harpoonStuckFrames: 36,
  /** Altura del arpón sobre el piso de los muelles: le pega a quien está parada, se salta. */
  harpoonHeight: 12,
  /** Con la mitad de la vida o menos tira dos arpones seguidos; separación entre ellos. */
  doubleShotHp: 4,
  secondShotDelay: 26,
  /** Pausa después de un golpe antes de seguir. */
  recoilFrames: 30,
  recoilSpeed: 2,
  /** Balanceo sobre el agua: amplitud (px) y período (frames). */
  bobAmplitude: 1.5,
  bobPeriod: 70,
} as const;
