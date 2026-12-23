/**
 * Constantes de física y cámara. ÚNICO lugar donde se ajusta cómo se siente el juego.
 * Unidades: píxeles y frames (1/60 s). Velocidades en px/frame, aceleraciones en px/frame².
 * Ángulos en grados, sentido antihorario (0 = piso, 90 = pared derecha, 180 = techo, 270 = pared izquierda).
 * Referencia: Sonic Physics Guide (Sonic Retro). Solo se replica el comportamiento.
 */
export const PHYS = {
  // Suelo
  acceleration: 0.046875,
  deceleration: 0.5,
  friction: 0.046875,
  topSpeed: 6,
  /** Velocidad a la que queda al dar vuelta presionando la dirección contraria. */
  turnaroundSpeed: 0.5,
  /** Tope absoluto de ground speed / xsp (evita atravesar paredes). */
  maxSpeed: 16,

  // Pendientes
  slopeFactor: 0.125,
  slopeFactorRollUp: 0.078125,
  slopeFactorRollDown: 0.3125,
  /** Quieta en pendientes más suaves que esto, no resbala. */
  slopeStandStillAngle: 30,

  // Aire
  gravity: 0.21875,
  jumpForce: 6.5,
  /** Al soltarse de un cable saltando: fracción del salto. */
  hangJumpFactor: 0.75,
  /** Al soltar salto subiendo más rápido que esto, se corta a este valor. */
  jumpReleaseSpeed: 4,
  airAcceleration: 0.09375,
  /** Rozamiento del aire: activo si -airDragMinYsp < ysp < 0. */
  airDragMinYsp: 4,
  maxFallSpeed: 16,
  /** Si se salta rodando, no hay control horizontal en el aire (clásico). */
  rollJumpLock: true,
  /** Distancia mínima al techo para poder saltar. */
  jumpCeilingClearance: 6,

  // Rodar
  rollFriction: 0.0234375,
  rollDeceleration: 0.125,
  rollMinSpeed: 1.03125,
  /** Rodando más lento que esto, se para. */
  rollStopSpeed: 0.5,

  // Spin dash
  spindashBase: 8,
  spindashChargeStep: 2,
  spindashMaxRev: 8,

  // Paredes y techo
  /** Debajo de esta velocidad se despega o resbala de pendientes empinadas, paredes y techo. */
  slipSpeed: 2.5,
  /** Rango de ángulos (desde el piso) donde puede resbalar. */
  slipAngleMin: 35,
  /** Rango de ángulos donde directamente se cae. */
  fallAngleMin: 69,
  slipNudge: 0.5,
  controlLockFrames: 30,

  // Hitbox (radios, en px). Total = 2r + 1.
  standWidthRadius: 9,
  /** Arenita es cuadrúpeda: de pie mide lo mismo que hecha bolita (ver DECISIONES). */
  standHeightRadius: 14,
  rollWidthRadius: 7,
  rollHeightRadius: 14,
  pushRadius: 10,
  /** En piso plano, los sensores de pared bajan esta cantidad (choca con escalones bajos). */
  pushFlatOffset: 8,
  /** Distancia máxima para seguir pegada al suelo. */
  groundStickMax: 14,
  groundStickSpeedMargin: 4,
  /** Solo hace equilibrio en un borde casi plano: en una pendiente el sensor de abajo queda lejos sin que haya precipicio. */
  balanceMaxAngle: 10,
  /** Distancias más negativas que esto en el suelo se ignoran (es una pared, no piso). */
  groundSnapMinDistance: -14,
  /** Margen de aterrizaje: distancia >= -(ysp + esto). */
  landingMargin: 8,

  // Sensores
  sensorMaxExtend: 32,
  sensorMaxRegress: 32,
  /** Separación lateral de las muestras para calcular el ángulo del suelo. */
  angleSampleSpread: 8,

  // Daño y muerte
  /** Al recibir daño sale despedida hacia atrás con esta velocidad (x lejos del peligro, y hacia arriba). */
  hurtXSpeed: 2,
  hurtYSpeed: 4,
  /** Gravedad mientras está herida (un poco menor que la normal). */
  hurtGravity: 0.1875,
  /** Al morir salta hacia arriba con esta velocidad y cae sin colisiones. */
  deathYSpeed: 7,

  // Pantuflas veloces (monitor): reemplazan a los valores normales mientras duran.
  shoesTopSpeed: 12,
  shoesAcceleration: 0.09375,
  shoesFriction: 0.09375,
  shoesAirAcceleration: 0.1875,
  shoesRollFriction: 0.046875,

  // Bajo el agua (como el clásico: todo más lento y flotando)
  waterTopSpeed: 3,
  waterAcceleration: 0.0234375,
  waterDeceleration: 0.25,
  waterFriction: 0.0234375,
  waterAirAcceleration: 0.046875,
  waterRollFriction: 0.01171875,
  waterRollDeceleration: 0.0625,
  waterGravity: 0.0625,
  waterJumpForce: 3.5,
  waterJumpReleaseSpeed: 2,
  waterHurtGravity: 0.0625,
  waterHurtXSpeed: 1,
  waterHurtYSpeed: 2,
  /** Al entrar al agua: xsp se multiplica por esto e ysp por `waterEntryYFactor`. */
  waterEntryXFactor: 0.5,
  waterEntryYFactor: 0.25,
  /** Al salir del agua subiendo, ysp se multiplica por esto (salta fuera). */
  waterExitYFactor: 2,

  // Visual
  /** Grados por frame con que la rotación visual vuelve a 0 en el aire. */
  airRotationReturn: 2.8125,

  // Habilidades de debug
  flySpeed: 4,
  flyFastSpeed: 12,
} as const;

export const CAMERA = {
  /** Ventana horizontal de seguimiento: desde (centro - ancho) hasta el centro. */
  horizontalWindow: 16,
  maxScrollSpeed: 16,
  /** Desplazamiento máximo de look-ahead horizontal. */
  lookaheadMax: 64,
  lookaheadSpeedThreshold: 6,
  lookaheadPan: 2,
  /** Punto focal vertical en pantalla (desde arriba). */
  focalY: 112,
  airWindow: 32,
  groundScrollSlow: 6,
  groundScrollFast: 16,
  groundFastSpeed: 8,
  lookDelayFrames: 60,
  lookUpMax: 104,
  lookDownMax: 88,
  lookPan: 2,
  spindashLagFrames: 16,
} as const;
