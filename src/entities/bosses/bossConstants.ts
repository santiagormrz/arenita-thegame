/** Constantes de los jefes (px y frames). */
export const BOSS = {
  /** Golpes para vencer a un jefe (el final tiene los suyos: `FINAL.hp`). */
  hp: 5,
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
  doubleShotHp: 3,
  secondShotDelay: 26,
  /** Pausa después de un golpe antes de seguir. */
  recoilFrames: 30,
  recoilSpeed: 2,
  /** Balanceo sobre el agua: amplitud (px) y período (frames). */
  bobAmplitude: 1.5,
  bobPeriod: 70,
} as const;

/** La Aspiradora en una cortadora de pasto gigante (jefe de Barrancas). */
export const MOWER = {
  /** Llano de abajo (izquierda) y de arriba (derecha) de la arena; en el medio, la pendiente. */
  flatBottom: 96,
  flatTop: 96,
  /** Medio ancho y alto de la cortadora (cuchillas, motor, ruedas). */
  bodyHalfWidth: 30,
  bodyHeight: 28,
  /** La Aspiradora sentada arriba, un poco hacia atrás. */
  pilotOffsetX: 8,
  pilotHalfWidth: 17,
  pilotHalfHeight: 12,
  /** Entrada desde la derecha, fuera de la pantalla. */
  introSpeed: 1.5,
  /** Acelera el motor antes de bajar (aviso), al principio y con la vida al mínimo. */
  revFrames: 80,
  revFramesMin: 40,
  /** Bajada: aceleración y velocidad máxima (px/frame). */
  chargeAccel: 0.14,
  chargeSpeed: 4,
  chargeSpeedMax: 6,
  /** Mareada después de estrolarse (la ventana para pegarle) y el rebotecito. */
  crashFrames: 110,
  crashFramesMin: 75,
  crashBounce: 1.2,
  crashBounceFrames: 14,
  /** Subida marcha atrás. */
  climbSpeed: 0.9,
  climbSpeedMax: 1.5,
  /** Con esta vida o menos, al subir escupe terrones cada tanto. */
  clumpHp: 3,
  clumpEvery: 50,
  /** Terrón: medio tamaño, velocidad hacia arriba, gravedad, frames de vuelo y tope horizontal. */
  clumpHalfSize: 5,
  clumpVy: -4.2,
  clumpGravity: 0.16,
  clumpFlight: 52,
  clumpMaxVx: 3.2,
} as const;

/** La Aspiradora en un camión robot (jefe del Túnel): persecución sobre la ruta que corre. */
export const TRUCK = {
  /** Medio largo y alto del camión; la puerta de atrás está a la izquierda. */
  bodyHalfWidth: 44,
  bodyHeight: 46,
  /** Dónde va el camión normalmente: a esto del borde derecho de la arena (su centro). */
  homeFromRight: 72,
  /** Velocidad de la ruta (lo que arrastra a quien pisa el piso), al principio y con la vida al mínimo. */
  scroll: 1.2,
  scrollMax: 1.6,
  /** Mientras La Aspiradora se asoma, el camión afloja: la ruta casi no arrastra (la ventana para pegarle). */
  leanScroll: 0.3,
  /** Cómo acelera la ruta al empezar y frena al final (px/frame por frame). */
  scrollRamp: 0.03,
  /** Entrada: viene desde atrás de la pantalla. */
  introSpeed: 4,
  /** Va y viene un poco mientras anda (amplitud y período). */
  swayAmplitude: 6,
  swayPeriod: 120,
  /** Frames de crucero entre ataques, al principio y al final. */
  cruiseFrames: 90,
  cruiseFramesMin: 50,
  /** Abre la puerta (aviso) y tira cubiertas. */
  doorFrames: 34,
  /** Después de tirar, La Aspiradora se asoma por la puerta: la ventana para pegarle. */
  leanFrames: 140,
  leanFramesMin: 105,
  /** Mientras se asoma, el camión se arrima hacia atrás esto (px). */
  leanBack: 95,
  /** La Aspiradora asomada: alto sobre el piso y medio tamaño. */
  pilotHeight: 32,
  pilotHalfWidth: 10,
  pilotHalfHeight: 11,
  /** Zona donde se le pega a La Aspiradora asomada (más grande que el dibujo: es difícil apuntar con la ruta corriendo). */
  weakHalfWidth: 18,
  weakHalfHeight: 18,
  /** Cubierta: medio tamaño, velocidad hacia atrás sobre la ruta, salto inicial, gravedad y rebote. */
  tireHalfSize: 7,
  tireRoll: 1.6,
  tireVy: -3,
  tireGravity: 0.25,
  tireBounce: 0.55,
  /** Con esta vida o menos tira dos cubiertas, separadas por esto. */
  doubleTireHp: 3,
  secondTireDelay: 22,
  /** Frenada (cada tantos ataques): luces de freno (aviso), marcha atrás y vuelta. */
  brakeEvery: 3,
  brakeFrames: 60,
  brakeFramesMin: 40,
  reverseSpeed: 5,
  returnSpeed: 3.2,
  /** Hasta dónde llega marcha atrás: a esto del borde izquierdo (su cola). */
  reverseStop: 24,
} as const;

/** La Aspiradora en el colectivo blindado (jefe del Centro). */
export const BUS = {
  /** Medio largo y alto del colectivo (px). */
  bodyHalfWidth: 44,
  bodyHeight: 44,
  /** Entra por la derecha a esta velocidad. */
  introSpeed: 3,
  /** Estacionado en una punta: cuánto se queda (La Aspiradora asomada tirando conos). */
  parkFrames: 150,
  parkFramesMin: 100,
  /** Cuándo asoma La Aspiradora por la escotilla y cuánto tarda en subir. */
  hatchDelay: 20,
  hatchRise: 12,
  /** Conos: cada cuánto tira (frames), primer tiro y vuelo. */
  throwEvery: 60,
  throwEveryMin: 34,
  coneHalfSize: 6,
  coneVy: -5,
  coneGravity: 0.22,
  /** Aviso antes de arrancar (bocinazo y faros). */
  honkFrames: 50,
  honkFramesMin: 30,
  /** Embestida de punta a punta: velocidad máxima y aceleración. */
  chargeSpeed: 4.5,
  chargeSpeedMax: 6.5,
  chargeAccel: 0.25,
  /** Frena en la otra punta (derrapa) y da la vuelta. */
  brakeFrames: 30,
  /** La Aspiradora: dónde asoma (desde la cola del colectivo) y su caja. */
  pilotFromRear: 32,
  /** Cuánto más asoma La Aspiradora por encima del techo (así se le pega sin rozar el techo). */
  pilotPop: 10,
  pilotHalfWidth: 10,
  pilotHalfHeight: 10,
} as const;

/** El Jefe de la banda en los techos (px y frames). */
export const GANG = {
  /** Caja del cuerpo (parado o mareado). */
  halfWidth: 14,
  halfHeight: 14,
  /** El tanque de agua: en el medio de la arena, la tapa a esta altura sobre el piso. */
  tankHeight: 100,
  tankHalfWidth: 26,
  /** Entra corriendo por la derecha a esta velocidad y trepa la escalera del tanque. */
  runSpeed: 4,
  climbSpeed: 3,
  /** Arriba del tanque, mirando: cuánto se queda. */
  perchFrames: 90,
  perchFramesMin: 45,
  /** Se agazapa (aviso) antes de tirarse. */
  crouchFrames: 30,
  crouchFramesMin: 18,
  /** El salto hasta donde está Arenita: duración fija y gravedad. */
  leapFrames: 54,
  leapGravity: 0.25,
  /** Con rabia salta dos veces: pausa entre un salto y otro. */
  rageLeaps: 0.4,
  relandFrames: 16,
  /** Mareado al caer (ahí se le pega). */
  dizzyFrames: 110,
  dizzyFramesMin: 80,
  /** Con esta vida o menos, al caer salen tejas para los dos lados. */
  tileHp: 3,
  tileSpeed: 3.5,
  tileHalfSize: 5,
  /** Después de un golpe se recupera rápido y vuelve al tanque. */
  recoverFrames: 20,
  /** Huida: corre por los techos. */
  escapeSpeed: 4.5,
} as const;

/** La Aspiradora en la súper aspiradora de la plaza (px y frames). */
export const PLAZA = {
  /** Medio largo y alto del cuerpo (el tacho). */
  bodyHalfWidth: 34,
  bodyHeight: 34,
  /** Entra por la derecha a esta velocidad. */
  introSpeed: 2.5,
  /** Andando de punta a punta. */
  driveSpeed: 1.4,
  driveSpeedMax: 2.4,
  /** Al llegar a una punta, frena y da la vuelta. */
  turnFrames: 24,
  /** Aviso (ruido de motor) y succión. */
  warnFrames: 45,
  warnFramesMin: 28,
  suckFrames: 150,
  suckFramesMax: 190,
  /** Arrastre de la succión (px/frame) y hasta dónde llega. */
  pullSpeed: 1.1,
  pullSpeedMax: 1.7,
  pullReach: 180,
  /** El cabezal: centro a esta distancia del borde de adelante, caja. */
  nozzleOut: 18,
  nozzleHalfWidth: 10,
  nozzleHalfHeight: 8,
  /** Escupe pelusa: cuánto queda abierta la cúpula, bolas por ráfaga y cada cuánto. */
  spitFrames: 200,
  spitFramesMin: 160,
  balls: 1,
  ballsMax: 3,
  ballEvery: 34,
  ballDelay: 24,
  ballSpeed: 2.6,
  ballSpeedMax: 3.4,
  ballHalfSize: 7,
  /** La Aspiradora en la cúpula: arriba del tacho, un poco hacia atrás, y su caja. */
  pilotBack: 8,
  pilotPop: 10,
  pilotHalfWidth: 10,
  pilotHalfHeight: 10,
  /** La cúpula se abre o se cierra en tantos frames. */
  lidFrames: 12,
  /** Al empezar: aspira a la banda. */
  gulpFrames: 70,
  /** La banda: dónde espera (desde el borde izquierdo) y velocidad al escaparse. */
  bandFrom: 110,
  bandGap: 34,
  bandFleeSpeed: 3.2,
} as const;

/** La Aspiradora gigante (jefe final, en el living de la casa). */
export const FINAL = {
  /** El robot es un disco bajo: medio ancho y alto (se salta por arriba). */
  bodyHalfWidth: 46,
  bodyHeight: 28,
  introSpeed: 2,
  /** Golpes para vencerlo: dos por fase. */
  hp: 6,
  /** Vida a la que empieza cada fase: 1 = succión y pelusa, 2 = embestidas, 3 = todo (y la banda ayuda). */
  stage2At: 4,
  stage3At: 2,
  /** Cambio de fase: ruge sin poder recibir golpes. */
  roarFrames: 70,
  /** Andando a una punta y dando la vuelta. */
  driveSpeed: 1.6,
  driveSpeedMax: 2.6,
  turnFrames: 24,
  /** Succión: aviso, duración, arrastre y alcance. */
  warnFrames: 45,
  warnFramesMin: 30,
  suckFrames: 140,
  suckFramesMax: 180,
  pullSpeed: 1.1,
  pullSpeedMax: 1.8,
  pullReach: 180,
  /** El cepillo de adelante (lastima mientras gira: aspirando o embistiendo). */
  brushOut: 6,
  brushHalfWidth: 8,
  brushHalfHeight: 6,
  /** Escupe pelusa con la cúpula abierta (ahí se le pega). */
  spitFrames: 190,
  spitFramesMin: 150,
  balls: 2,
  ballsMax: 3,
  ballEvery: 34,
  ballDelay: 24,
  ballSpeed: 2.8,
  ballSpeedMax: 3.6,
  ballHalfSize: 7,
  /** Embestida: aviso (patina en el lugar), velocidad, y mareada contra la pared (cúpula abierta). */
  revFrames: 50,
  revFramesMin: 32,
  chargeSpeed: 4.6,
  chargeSpeedMax: 6,
  stunFrames: 150,
  stunFramesMin: 110,
  /** La Aspiradora en la cúpula, arriba del disco. */
  pilotBack: 4,
  pilotPop: 10,
  pilotHalfWidth: 10,
  pilotHalfHeight: 10,
  /** Con la cúpula abierta se le pega en toda la parte de arriba del medio (medio ancho). */
  weakHalfWidth: 24,
  lidFrames: 12,
  /** El Jefe de la banda: entra corriendo y traba una rueda; queda trabada (cúpula abierta). */
  helperSpeed: 4,
  jamFrames: 260,
} as const;
