import { Layer, type CollisionMap } from '../../physics/collision/types';
import { PlayerBody, type PhysicsInput } from '../../physics/player/PlayerBody';
import { stepPlayer, type PhysicsWorld } from '../../physics/player/playerPhysics';
import { PHYS } from '../../physics/constants';
import type { Ball } from './Ball';
import { BallEvent, type View } from './ballEvent';
import { COMPANION } from './companionConstants';
import { followInput, newFollowState, type FollowState } from './followAI';
import { InputHistory } from './InputHistory';

/** follow: IA normal · player: la maneja el jugador 2 · respawn: bajando con la bolsa · ball: distraída con la pelota. */
export type CompanionMode = 'follow' | 'player' | 'respawn' | 'ball';

/** Lo que Alaska necesita saber del juego en cada paso. */
export interface CompanionContext {
  view: View;
  deathY: number;
  bossActive: boolean;
  chaseActive: boolean;
  /** Hay un enemigo débil cerca (Fase 6): también la hace ladrar. */
  weakEnemyNear?: boolean;
}

export interface CompanionEvents {
  barked: boolean;
  respawned: boolean;
  ballEnded: boolean;
}

function anyInput(i: PhysicsInput): boolean {
  return i.left || i.right || i.up || i.down || i.jumpHeld || i.jumpPressed;
}

function inView(x: number, y: number, v: View, margin: number): boolean {
  return x >= v.x - margin && x <= v.x + v.w + margin && y >= v.y - margin && y <= v.y + v.h + margin;
}

/** Alaska: la compañera. Nunca muere; sigue a Arenita, ladra, juega con la pelota o la maneja el jugador 2. */
export class Companion {
  readonly body: PlayerBody;
  mode: CompanionMode = 'follow';
  private readonly history: InputHistory;
  private follow: FollowState = newFollowState();
  private player2Idle = 0;
  private offscreen = 0;
  private stuck = 0;
  private stuckAnchorX: number;
  private leaderIdle = 0;
  private barkCooldown = 0;
  /** Frames que le quedan al "¡Guau!" en pantalla. */
  barkTimer = 0;
  /** Si la manejaba el jugador 2 antes de reaparecer, se la devuelve al terminar. */
  private returnToPlayer = false;
  /** Dónde estaba Arenita el paso anterior (la bolsa acompaña su desplazamiento). */
  private lastLeaderX: number | null = null;
  ballEvent: BallEvent | null = null;
  /** Pelota soltada que sigue rodando hasta salir de cámara. */
  looseBall: Ball | null = null;

  constructor(x: number, y: number) {
    this.body = new PlayerBody(x, y);
    this.history = new InputHistory(COMPANION.followDelay + 1, x, y);
    this.stuckAnchorX = x;
  }

  /** Distraída con la pelota: no ataca ni ladra. */
  get distracted(): boolean {
    return this.mode === 'ball';
  }

  /** Su salto/giro daña enemigos (Fase 6), salvo distraída o reapareciendo. */
  get canAttack(): boolean {
    return (this.mode === 'follow' || this.mode === 'player') && (this.body.rolling || this.body.jumping);
  }

  /** Puede empezar un evento "pelota". */
  get readyForBall(): boolean {
    return this.mode === 'follow';
  }

  /** Vuelve a empezar junto a Arenita (al reiniciar el nivel). */
  reset(x: number, y: number): void {
    this.body.reset(x, y);
    this.history.fill(x, y);
    this.mode = 'follow';
    this.follow = newFollowState();
    this.player2Idle = this.offscreen = this.stuck = this.leaderIdle = this.barkCooldown = this.barkTimer = 0;
    this.stuckAnchorX = x;
    this.ballEvent = null;
    this.looseBall = null;
    this.lastLeaderX = null;
  }

  startBallEvent(view: View, forward: 1 | -1): void {
    if (!this.readyForBall) return;
    this.ballEvent = new BallEvent(view, forward);
    this.mode = 'ball';
  }

  /**
   * Un paso. Llamar después de mover a Arenita, con la entrada que usó Arenita y la del
   * jugador 2 (NO_INPUT si no hay).
   */
  step(leader: PlayerBody, leaderInput: PhysicsInput, player2: PhysicsInput, ctx: CompanionContext, world: PhysicsWorld): CompanionEvents {
    const ev: CompanionEvents = { barked: false, respawned: false, ballEnded: false };
    this.history.push(leaderInput, leader.x, leader.y);
    if (this.barkTimer > 0) this.barkTimer--;
    if (this.barkCooldown > 0) this.barkCooldown--;

    // Jefe o persecución: el evento se cancela y vuelve de inmediato.
    if (this.mode === 'ball' && (ctx.bossActive || ctx.chaseActive)) this.endBall(ev);

    // El jugador 2 toma el control con cualquier entrada; sin entradas un rato, vuelve la IA.
    if (anyInput(player2)) {
      this.player2Idle = 0;
      if (this.mode === 'follow' || this.mode === 'ball') {
        if (this.mode === 'ball') this.endBall(ev);
        this.mode = 'player';
      }
    } else if (this.mode === 'player' && ++this.player2Idle >= COMPANION.player2IdleFrames) {
      this.mode = 'follow';
      this.follow = newFollowState();
    }

    if (this.mode === 'respawn') {
      this.stepRespawn(leader, ctx, world.map);
    } else {
      this.stepBody(leader, player2, world, ev);
      if (this.needsRespawn(leader, ctx)) {
        if (this.mode === 'ball') this.endBall(ev);
        this.startRespawn(leader, ctx.view);
        ev.respawned = true;
      }
    }

    if (this.looseBall) {
      this.looseBall.step(world.map);
      if (!inView(this.looseBall.x, this.looseBall.y, ctx.view, COMPANION.offscreenMargin)) this.looseBall = null;
    }
    this.updateBark(leader, ctx, ev);
    this.lastLeaderX = leader.x;
    return ev;
  }

  private stepBody(leader: PlayerBody, player2: PhysicsInput, world: PhysicsWorld, ev: CompanionEvents): void {
    const a = this.body;
    let input: PhysicsInput;
    if (this.mode === 'player') input = player2;
    else if (this.mode === 'ball' && this.ballEvent) input = this.ballEvent.alaskaInput(a);
    else input = followInput(a, this.history.get(COMPANION.followDelay), this.follow);

    stepPlayer(a, input, world);

    if (this.mode === 'follow') this.catchUp(leader);
    if (this.mode === 'ball' && this.ballEvent && this.ballEvent.step(world.map, a, leader.x)) this.endBall(ev);
  }

  /** Lejos de Arenita, acelera más allá de su velocidad normal para alcanzarla. */
  private catchUp(leader: PlayerBody): void {
    const a = this.body;
    const dx = leader.x - a.x;
    if (!a.grounded || a.angle !== 0 || Math.abs(dx) < COMPANION.catchUpDistance) return;
    if (Math.sign(a.gsp) !== Math.sign(dx)) return;
    const speed = Math.min(Math.abs(a.gsp) + COMPANION.catchUpAccel, Math.max(COMPANION.catchUpMaxSpeed, Math.abs(a.gsp)));
    a.gsp = Math.sign(dx) * speed;
    a.xsp = a.gsp;
  }

  private needsRespawn(leader: PlayerBody, ctx: CompanionContext): boolean {
    const a = this.body;
    if (a.y > ctx.deathY) return true;

    this.offscreen = inView(a.x, a.y, ctx.view, COMPANION.offscreenMargin) ? 0 : this.offscreen + 1;
    if (this.offscreen >= COMPANION.offscreenFrames) return true;

    if (this.mode !== 'follow') {
      this.stuck = 0;
      this.stuckAnchorX = a.x;
      return false;
    }
    if (Math.abs(a.x - this.stuckAnchorX) > COMPANION.stuckMoveTolerance || Math.abs(leader.x - a.x) < COMPANION.stuckDistance) {
      this.stuckAnchorX = a.x;
      this.stuck = 0;
      return false;
    }
    return ++this.stuck >= COMPANION.stuckFrames;
  }

  private startRespawn(leader: PlayerBody, view: View): void {
    const x = leader.x - leader.facing * COMPANION.respawnOffsetX;
    this.body.reset(x, view.y - COMPANION.respawnAboveView);
    this.body.grounded = false;
    this.body.facing = leader.facing;
    this.returnToPlayer = this.mode === 'player';
    this.mode = 'respawn';
    this.offscreen = this.stuck = 0;
  }

  /** Baja colgada de la bolsa hasta la altura de Arenita y se suelta donde haya lugar, con Arenita en el piso. */
  private stepRespawn(leader: PlayerBody, ctx: CompanionContext, map: CollisionMap): void {
    const a = this.body;
    const targetX = leader.x - leader.facing * COMPANION.respawnOffsetX;
    const dx = targetX - a.x;
    // Deriva propia más lo que se movió Arenita: así no se queda atrás si ella corre.
    const drift = COMPANION.parachuteDrift + Math.abs(leader.x - (this.lastLeaderX ?? leader.x));
    a.x += Math.max(-drift, Math.min(drift, dx));
    let y = Math.max(a.y + COMPANION.parachuteFallSpeed, ctx.view.y - COMPANION.respawnAboveView);
    // Con Arenita en el aire no baja más que la altura de suelta (pero tampoco sube si ella salta).
    const releaseY = leader.y - COMPANION.respawnReleaseAbove;
    if (!leader.grounded && y > releaseY) y = Math.max(a.y, releaseY);
    a.y = y;
    a.facing = leader.x >= a.x ? 1 : -1;
    a.xsp = a.gsp = 0;
    a.ysp = COMPANION.parachuteFallSpeed;

    // Solo se suelta con Arenita en el piso: si no, podría caer de nuevo a un pozo.
    if (leader.grounded && a.y >= leader.y - COMPANION.respawnReleaseAbove && !this.overlapsSolid(map)) {
      this.mode = this.returnToPlayer ? 'player' : 'follow';
      this.returnToPlayer = false;
      this.follow = newFollowState();
      this.history.fill(leader.x, leader.y);
      this.stuckAnchorX = a.x;
    }
  }

  private overlapsSolid(map: CollisionMap): boolean {
    const a = this.body;
    const w = PHYS.standWidthRadius;
    const h = PHYS.standHeightRadius;
    for (const [px, py] of [
      [a.x, a.y],
      [a.x - w, a.y - h],
      [a.x + w, a.y - h],
      [a.x - w, a.y + h],
      [a.x + w, a.y + h],
    ] as const) {
      if (map.isSolid(Math.floor(px), Math.floor(py), Layer.A, 'up')) return true;
    }
    return false;
  }

  private endBall(ev: CompanionEvents): void {
    if (this.ballEvent) this.looseBall = this.ballEvent.release(this.body);
    this.ballEvent = null;
    if (this.mode === 'ball') this.mode = 'follow';
    this.follow = newFollowState();
    ev.ballEnded = true;
  }

  private updateBark(leader: PlayerBody, ctx: CompanionContext, ev: CompanionEvents): void {
    const leaderStill = leader.grounded && leader.gsp === 0;
    this.leaderIdle = leaderStill ? this.leaderIdle + 1 : 0;
    if (this.mode !== 'follow' || this.barkCooldown > 0 || !this.body.grounded) return;
    if (Math.abs(leader.x - this.body.x) > COMPANION.barkMaxDistance) return;
    if (this.leaderIdle >= COMPANION.barkLeaderIdle || ctx.weakEnemyNear === true) {
      ev.barked = true;
      this.barkTimer = COMPANION.barkDuration;
      this.barkCooldown = COMPANION.barkCooldown;
      this.leaderIdle = 0;
    }
  }
}
