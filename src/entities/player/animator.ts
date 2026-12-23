import { FOOT_SINK } from '../../art/sprites/feet';
import type { AnimationDef } from '../../art/spritesheet';
import { angleDelta, normalizeAngle } from '../../physics/angles';
import { ANIM } from './animConstants';

/** Lo que el animador necesita saber del cuerpo físico (subconjunto de `PlayerBody`). */
export interface AnimSource {
  gsp: number;
  xsp: number;
  ysp: number;
  grounded: boolean;
  rolling: boolean;
  jumping: boolean;
  spindashing: boolean;
  skidding: boolean;
  pushing: boolean;
  balancing: boolean;
  edgeSide: -1 | 0 | 1;
  crouching: boolean;
  lookingUp: boolean;
  facing: 1 | -1;
  visualAngle: number;
  /** Medio ancho del cuerpo (los sensores de piso están a esta distancia del centro). */
  widthRadius?: number;
  hurt: boolean;
  dead: boolean;
  sprung: boolean;
  /** Colgada de un cable (opcional: los tests viejos no lo dan). */
  hanging?: boolean;
  /** Dónde se agarra si va colgada de las patas; null = sentada (hamaca). */
  hangGrip?: { x: number; y: number } | null;
}

/** Cómo dibujar a Arenita este paso. */
export interface AnimView {
  animation: string;
  frame: string;
  /** El sprite está dibujado mirando a la derecha. */
  flipX: boolean;
  /** Rotación en grados antihorarios (sigue la superficie, suavizada). */
  rotation: number;
  /** Cuánto bajar el dibujo hacia el piso (px, a lo largo de su eje): ver `slopeSink`. */
  sink: number;
}

/**
 * En una pendiente el cuerpo se apoya en el sensor de la punta de arriba (a `widthRadius` del
 * centro), así que el centro queda separado del piso unos píxeles. El dibujo se baja eso, medido
 * a lo largo de su eje (perpendicular a la superficie): widthRadius · |sen(desvío)|, con el desvío
 * respecto del eje del modo (piso, pared o techo).
 */
export function slopeSink(angle: number, widthRadius: number): number {
  const a = normalizeAngle(angle);
  const axis = Math.round(a / 90) * 90;
  const rel = angleDelta(axis, a);
  return widthRadius * Math.abs(Math.sin((rel * Math.PI) / 180));
}

/**
 * Animación que la física no decide y fija el juego (festejo, comer; en Alaska también
 * ladrar, sorpresa y colgada de la bolsa). Tiene que existir en la hoja.
 */
export type AnimOverride = string;

/** Ángulo visual objetivo: el de la superficie, salvo casi en el piso, donde queda derecho. */
export function targetRotation(angle: number): number {
  const a = normalizeAngle(angle);
  return Math.min(a, 360 - a) < ANIM.rotationDeadZone ? 0 : a;
}

/** Un paso de suavizado hacia `target` por el camino más corto. */
export function smoothRotation(current: number, target: number): number {
  const d = angleDelta(current, target);
  if (Math.abs(d) < 0.5) return target;
  return normalizeAngle(current + d * ANIM.rotationSmoothing);
}

/** Duración del cuadro `index` de `def` a la velocidad `speed`. */
export function frameDuration(def: AnimationDef, index: number, speed: number): number {
  const own = def.durations?.[index];
  if (own !== undefined) return own;
  const t = def.timing;
  if (t.kind === 'fixed') return t.frames;
  return Math.max(t.min, Math.floor(t.base - Math.abs(speed)));
}

/** Animaciones que no rotan con la superficie (la bolita gira por su cuenta). */
const UPRIGHT = new Set(['ball', 'hurt', 'death', 'hang', 'ride']);

function jumpPhase(ysp: number): string {
  if (ysp < -ANIM.jumpApexSpeed) return 'jumpUp';
  if (ysp > ANIM.jumpApexSpeed) return 'jumpFall';
  return 'jumpApex';
}

function moveAnimation(speed: number): string {
  if (speed < ANIM.walkMaxSpeed) return 'walk';
  if (speed < ANIM.runMaxSpeed) return 'run';
  return 'sprint';
}

/** Elige animación según el estado físico (lógica pura, sin reloj). */
export function selectAnimation(p: AnimSource, idleFrames: number): string {
  if (p.dead) return 'death';
  if (p.hurt) return 'hurt';
  if (p.spindashing) return 'spindash';
  // Colgada de un cable: estirada, agarrada con las patas de adelante; en la hamaca, sentada.
  if (p.hanging) return p.hangGrip ? 'hang' : 'ride';
  if (!p.grounded) {
    // Salta como una gata, no hecha bolita; solo rueda en el aire si venía rodando.
    if (p.jumping || p.sprung) return jumpPhase(p.ysp);
    if (p.rolling) return 'ball';
    if (p.ysp > ANIM.jumpApexSpeed) return 'jumpFall';
    return moveAnimation(Math.hypot(p.xsp, p.ysp));
  }
  if (p.rolling) return 'ball';
  if (p.skidding) return 'skid';
  if (p.pushing) return 'push';
  if (p.balancing) return 'balance';
  if (p.crouching) return 'crouch';
  if (p.lookingUp) return 'lookUp';
  const speed = Math.abs(p.gsp);
  if (speed === 0) {
    if (idleFrames >= ANIM.sleepAfter) return 'sleep';
    if (idleFrames >= ANIM.yawnAfter) return 'yawn';
    if (idleFrames >= ANIM.lieAfter) return 'lie';
    return 'idle';
  }
  return moveAnimation(speed);
}

/** Máquina de estados de animación de un personaje (Arenita o Alaska), conectada a la física. */
export class PlayerAnimator {
  private current = '';
  private index = 0;
  private timer = 0;
  private idleFrames = 0;
  private angle = 0;
  override: AnimOverride | null = null;

  constructor(private readonly animations: Readonly<Record<string, AnimationDef>>) {}

  get animation(): string {
    return this.current;
  }

  /** Avanza un paso de simulación y devuelve qué dibujar. */
  step(p: AnimSource): AnimView {
    const idle = p.grounded && p.gsp === 0 && !p.rolling && !p.spindashing && !p.crouching && !p.lookingUp
      && !p.balancing && !p.pushing && !p.skidding;
    this.idleFrames = idle ? this.idleFrames + 1 : 0;
    this.angle = smoothRotation(this.angle, targetRotation(p.visualAngle));

    const name = this.override ?? selectAnimation(p, this.idleFrames);
    const def = this.animations[name];
    if (def === undefined) throw new Error(`Animación desconocida: ${name}`);
    if (name !== this.current) {
      this.current = name;
      this.index = 0;
      this.timer = 0;
    } else {
      this.advance(def, p);
    }

    const frame = def.frames[this.index];
    if (frame === undefined) throw new Error(`Cuadro ${this.index} fuera de ${name}`);
    const facing = name === 'balance' && p.edgeSide !== 0 ? p.edgeSide : p.facing;
    return {
      animation: name,
      frame,
      flipX: facing < 0,
      rotation: UPRIGHT.has(name) ? 0 : this.angle,
      sink: p.grounded ? (UPRIGHT.has(name) ? 0 : slopeSink(p.visualAngle, p.widthRadius ?? 0)) + FOOT_SINK : 0,
    };
  }

  private advance(def: AnimationDef, p: AnimSource): void {
    const speed = p.grounded ? p.gsp : Math.max(Math.abs(p.xsp), ANIM.airBallMinSpeed);
    this.timer++;
    if (this.timer < frameDuration(def, this.index, speed)) return;
    this.timer = 0;
    if (this.index + 1 < def.frames.length) this.index++;
    else if (def.loop) this.index = def.loopFrom ?? 0;
  }
}
