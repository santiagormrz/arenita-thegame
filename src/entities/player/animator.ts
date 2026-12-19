import type { AnimationDef } from '../../art/spritesheet';
import { normalizeAngle } from '../../physics/angles';
import { ANIM } from './animConstants';

/** Lo que el animador necesita saber del cuerpo físico (subconjunto de `PlayerBody`). */
export interface AnimSource {
  gsp: number;
  xsp: number;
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
}

/** Cómo dibujar a Arenita este paso. */
export interface AnimView {
  animation: string;
  frame: string;
  /** El sprite está dibujado mirando a la derecha. */
  flipX: boolean;
  /** Rotación en grados antihorarios, ya cuantizada. */
  rotation: number;
}

/** Animaciones que la física no decide (daño, muerte, festejo): las fija el juego. */
export type AnimOverride = 'hurt' | 'death' | 'celebrate';

/** Ángulo visual cuantizado al paso clásico; cerca del piso queda en 0. */
export function snapRotation(angle: number, step: number = ANIM.rotationStep): number {
  const a = normalizeAngle(angle);
  const fromFloor = Math.min(a, 360 - a);
  if (fromFloor < ANIM.rotationDeadZone) return 0;
  return normalizeAngle(Math.round(a / step) * step);
}

/** Duración del cuadro `index` de `def` a la velocidad `speed`. */
export function frameDuration(def: AnimationDef, index: number, speed: number): number {
  const own = def.durations?.[index];
  if (own !== undefined) return own;
  const t = def.timing;
  if (t.kind === 'fixed') return t.frames;
  return Math.max(t.min, Math.floor(t.base - Math.abs(speed)));
}

const ROTATING = new Set(['walk', 'run', 'sprint']);

/** Elige animación según el estado físico (lógica pura, sin reloj). */
export function selectAnimation(p: AnimSource, idleFrames: number): string {
  if (p.spindashing) return 'spindash';
  if (p.rolling || (!p.grounded && p.jumping)) return 'ball';
  if (!p.grounded) return Math.abs(p.xsp) >= ANIM.runMaxSpeed ? 'sprint' : 'run';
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
  if (speed < ANIM.walkMaxSpeed) return 'walk';
  if (speed < ANIM.runMaxSpeed) return 'run';
  return 'sprint';
}

/** Máquina de estados de animación de Arenita, conectada a la física. */
export class PlayerAnimator {
  private current = '';
  private index = 0;
  private timer = 0;
  private idleFrames = 0;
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
      rotation: ROTATING.has(name) && p.grounded ? snapRotation(p.visualAngle) : 0,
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
