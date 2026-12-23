import { Layer } from '../collision/types';
import { PHYS } from '../constants';
import type { SensorHit } from '../collision/sensor';

/** Entrada que consume la física (independiente de teclado/gamepad/IA). */
export interface PhysicsInput {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
  jumpHeld: boolean;
  jumpPressed: boolean;
}

export const NO_INPUT: Readonly<PhysicsInput> = {
  left: false,
  right: false,
  up: false,
  down: false,
  jumpHeld: false,
  jumpPressed: false,
};

/** Lectura de un sensor del último paso (para el overlay de debug). */
export interface SensorDebug {
  name: 'A' | 'B' | 'C' | 'D' | 'E' | 'F';
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  hit: SensorHit | null;
  /** Si el resultado se usó (ganó o produjo colisión). */
  active: boolean;
}

/** Eventos de un paso (para cámara, sonido y animación). */
export interface StepEvents {
  jumped: boolean;
  landed: boolean;
  spindashCharged: boolean;
  spindashReleased: boolean;
  startedRoll: boolean;
  hitWall: boolean;
  hitCeiling: boolean;
  detached: boolean;
  /** Tocó el piso estando herida: vuelve el control. */
  recovered: boolean;
}

export function noEvents(): StepEvents {
  return {
    jumped: false,
    landed: false,
    spindashCharged: false,
    spindashReleased: false,
    startedRoll: false,
    hitWall: false,
    hitCeiling: false,
    detached: false,
    recovered: false,
  };
}

/** Estado físico completo de un personaje (Arenita o Alaska). Datos puros. */
export class PlayerBody {
  // Posición del centro (px, con subpíxeles) y velocidades (px/frame).
  x: number;
  y: number;
  xsp = 0;
  ysp = 0;
  /** Ground speed: velocidad a lo largo del suelo, positiva = "adelante" del modo actual. */
  gsp = 0;
  /** Ángulo del suelo (grados antihorario). 0 en el aire. */
  angle = 0;
  /** Rotación visual (se suaviza al volver a 0 en el aire). */
  visualAngle = 0;

  grounded = true;
  /** Rodando (en el suelo) o en bolita (en el aire). */
  rolling = false;
  /** En el aire por un salto (habilita el salto variable). */
  jumping = false;
  /** Saltó rodando: sin control aéreo. */
  airLocked = false;
  spindashing = false;
  spinrev = 0;
  crouching = false;
  lookingUp = false;
  skidding = false;
  pushing = false;
  balancing = false;
  /** Lado del borde al balancearse (1 = derecha, -1 = izquierda, 0 = ninguno). */
  edgeSide: -1 | 0 | 1 = 0;
  /** Frames restantes sin control horizontal en el suelo. */
  controlLock = 0;
  /** Herida: despedida hacia atrás sin control hasta tocar el piso. */
  hurt = false;
  /** Muerta: cae sin colisiones. */
  dead = false;
  /** Lanzada por un resorte (se dibuja como salto aunque no saltó). Se borra al aterrizar. */
  sprung = false;
  /** Pantuflas veloces activas. */
  speedShoes = false;
  /** Colgada de un cable: la física no la mueve (la lleva el cable, `Zipline`). */
  hanging = false;
  /** Colgada de las patas: dónde se agarra (el manillar del cable). null = sentada (hamaca). */
  hangGrip: { x: number; y: number } | null = null;
  /** Bajo el agua: física lenta y flotante (ver `water.ts`). */
  underwater = false;
  facing: 1 | -1 = 1;
  layer: Layer = Layer.A;

  widthRadius: number = PHYS.standWidthRadius;
  heightRadius: number = PHYS.standHeightRadius;

  /** Sensores del último paso (debug). */
  sensors: SensorDebug[] = [];

  constructor(x: number, y: number) {
    this.x = x;
    this.y = y;
  }

  /** Reinicia a quieta en una posición. */
  reset(x: number, y: number): void {
    Object.assign(this, new PlayerBody(x, y));
  }
}
