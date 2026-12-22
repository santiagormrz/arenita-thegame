import type { PhysicsInput, PlayerBody } from '../../physics/player/PlayerBody';
import { NO_INPUT } from '../../physics/player/PlayerBody';
import type { CollisionMap } from '../../physics/collision/types';
import { Ball } from './Ball';
import { BALL } from './ballConstants';

/** Rectángulo de la vista de cámara, en coordenadas del mundo. */
export interface View {
  x: number;
  y: number;
  w: number;
  h: number;
}

export type BallPhase = 'play' | 'surprise';

/** Un evento "pelota" en curso: Alaska la busca, juega, se sorprende y vuelve. */
export class BallEvent {
  /** Lo que pasó en el último paso (para el sonido): la revoleó o se sorprendió. */
  tossed = false;
  surprised = false;
  phase: BallPhase = 'play';
  timer: number = BALL.playFrames;
  readonly ball: Ball;
  private tossCooldown = 0;

  /** La pelota entra rebotando desde el borde de la vista opuesto a `forward` (hacia donde avanza Arenita). */
  constructor(view: View, forward: 1 | -1) {
    const x = forward > 0 ? view.x - BALL.radius * 2 : view.x + view.w + BALL.radius * 2;
    this.ball = new Ball(x, view.y + view.h * 0.35, forward * BALL.speed, -BALL.bounceSpeed);
  }

  /** Lo que hace Alaska: corre hacia la pelota y la revolea; en la sorpresa se queda dura. */
  alaskaInput(alaska: PlayerBody): PhysicsInput {
    if (this.phase === 'surprise') return { ...NO_INPUT };
    const dx = this.ball.x - alaska.x;
    const input: PhysicsInput = { ...NO_INPUT };
    if (Math.abs(dx) > BALL.reachDistance / 2) {
      input.left = dx < 0;
      input.right = dx > 0;
    }
    const above = this.ball.y < alaska.y - 20 && Math.abs(dx) < 40;
    if (above && alaska.grounded) {
      input.jumpPressed = true;
      input.jumpHeld = true;
    }
    return input;
  }

  /**
   * Avanza un paso. Devuelve true cuando terminó (Alaska vuelve a seguir a Arenita).
   * `homeX` es dónde está Arenita: la revolea para ese lado, así el juego queda en pantalla.
   */
  step(map: CollisionMap, alaska: PlayerBody, homeX: number): boolean {
    this.tossed = this.surprised = false;
    this.ball.step(map);
    if (this.tossCooldown > 0) this.tossCooldown--;

    if (this.phase === 'play') {
      const near = Math.hypot(this.ball.x - alaska.x, this.ball.y - alaska.y) < BALL.reachDistance + alaska.heightRadius;
      if (near && this.tossCooldown === 0) {
        this.ball.toss(homeX >= this.ball.x ? 1 : -1);
        this.tossed = true;
        this.tossCooldown = BALL.tossCooldown;
      }
      if (--this.timer <= 0) {
        this.phase = 'surprise';
        this.timer = BALL.surpriseFrames;
        this.surprised = true;
      }
      return false;
    }
    return --this.timer <= 0;
  }

  /** La suelta: la pelota sigue rodando sola, alejándose de Alaska. */
  release(alaska: PlayerBody): Ball {
    const away = this.ball.x >= alaska.x ? 1 : -1;
    this.ball.vx = away * BALL.speed;
    return this.ball;
  }
}

/** Zona de disparo del evento colocada en el nivel (en la Fase 7 viene de Tiled). */
export interface BallTrigger {
  x: number;
  fired: boolean;
}

export interface BallBlockers {
  bossActive: boolean;
  chaseActive: boolean;
  /** Alaska está con la IA normal (no reapareciendo, no controlada por el jugador 2, no en otro evento). */
  companionReady: boolean;
}

/**
 * Decide cuándo empieza un evento: cada trigger se consume al cruzarlo (una sola vez por acto),
 * aunque no dispare porque algo lo bloqueaba; se respetan el máximo por acto y la separación mínima.
 */
export class BallTriggers {
  private fired = 0;
  private lastFrame = Number.NEGATIVE_INFINITY;

  constructor(readonly triggers: BallTrigger[]) {}

  get eventsFired(): number {
    return this.fired;
  }

  check(prevX: number, x: number, frame: number, blockers: BallBlockers): boolean {
    let start = false;
    const lo = Math.min(prevX, x);
    const hi = Math.max(prevX, x);
    for (const t of this.triggers) {
      if (t.fired || t.x < lo || t.x > hi || prevX === x) continue;
      t.fired = true;
      const allowed =
        !blockers.bossActive &&
        !blockers.chaseActive &&
        blockers.companionReady &&
        this.fired < BALL.maxPerAct &&
        frame - this.lastFrame >= BALL.minSeparationFrames;
      if (allowed && !start) {
        start = true;
        this.fired++;
        this.lastFrame = frame;
      }
    }
    return start;
  }
}
