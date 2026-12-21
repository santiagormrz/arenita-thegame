import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { ClassicCamera } from '../core/camera/ClassicCamera';
import { BallTriggers } from '../entities/companion/ballEvent';
import { Companion, type CompanionContext, type CompanionEvents } from '../entities/companion/Companion';
import { COMPANION } from '../entities/companion/companionConstants';
import { BALL } from '../entities/companion/ballConstants';
import { ENEMY } from '../entities/enemies/enemyConstants';
import { EnemyWorld } from '../entities/enemies/EnemyWorld';
import { chainPoints } from '../entities/enemies/scoring';
import type { Enemy } from '../entities/enemies/types';
import { box } from '../objects/geometry';
import type { Level } from '../levels/Level';
import { OBJ } from '../objects/objectConstants';
import { ObjectWorld, prevState, type ObjectEvent } from '../objects/ObjectWorld';
import { PHYS } from '../physics/constants';
import { NO_INPUT, PlayerBody, type PhysicsInput } from '../physics/player/PlayerBody';
import { flyStep, hurtPlayer, killPlayer, stepPlayer, type PhysicsWorld } from '../physics/player/playerPhysics';
import { EatTracker } from './eating';
import { GAME } from './gameConstants';
import { PlayerStats } from './PlayerStats';

/** Lo que pasó en un paso de juego (para sonido, efectos y textos). */
export type GameEvent =
  | ObjectEvent
  | { type: 'lifeUp' }
  | { type: 'hurt' }
  | { type: 'shieldLost' }
  | { type: 'death' }
  | { type: 'respawn' }
  | { type: 'gameOver' }
  | { type: 'restart' }
  | { type: 'jump' }
  /** Un enemigo eliminado, por quién y cuántos puntos dio. */
  | { type: 'enemy'; x: number; y: number; points: number; by: 'arenita' | 'alaska' | 'ball' }
  | { type: 'bark'; stunned: number };

export interface SessionInput {
  p1: PhysicsInput;
  p2: PhysicsInput;
  /** Modo vuelo (debug): sin colisiones ni objetos. */
  fly: boolean;
}

/** Alaska arranca un poco detrás de Arenita. */
const COMPANION_START_OFFSET = 26;

/**
 * Una partida en un nivel: Arenita, Alaska, objetos, cámara, croquetas y vidas. Lógica pura:
 * la escena le pasa la entrada y dibuja lo que hay.
 */
export class PlaySession {
  readonly body: PlayerBody;
  readonly companion: Companion;
  readonly cam: ClassicCamera;
  objects: ObjectWorld;
  enemies: EnemyWorld;
  world: PhysicsWorld;
  /** Enemigos eliminados seguidos sin tocar el piso (combo). */
  chain = 0;
  /** Alaska no vuelve a chocar enemigos hasta que esto llegue a 0. */
  private companionHitCooldown = 0;
  stats = new PlayerStats();
  readonly eat = new EatTracker();
  ballTriggers: BallTriggers;
  ticks = 0;
  /** Frames desde que murió (null = viva). */
  deathTimer: number | null = null;
  /** Frames que quedan de "fin del juego" (null = no). */
  gameOverTimer: number | null = null;
  lastCompanionEvents: CompanionEvents = { barked: false, respawned: false, ballEnded: false };

  constructor(readonly level: Level) {
    this.objects = new ObjectWorld(level.map, level.objects);
    this.enemies = new EnemyWorld(level.enemies);
    this.world = { map: this.objects.map, switchers: level.switchers };
    this.body = new PlayerBody(level.start.x, level.start.y);
    this.companion = new Companion(level.start.x - COMPANION_START_OFFSET, level.start.y);
    this.cam = new ClassicCamera(GAME_WIDTH, GAME_HEIGHT, level.bounds);
    this.ballTriggers = this.makeBallTriggers();
    this.placeAt(level.start.x, level.start.y);
  }

  get view(): CompanionContext['view'] {
    return { x: this.cam.x, y: this.cam.y, w: GAME_WIDTH, h: GAME_HEIGHT };
  }

  get eating(): boolean {
    return this.eat.eating;
  }

  step(input: SessionInput): GameEvent[] {
    this.ticks++;
    const out: GameEvent[] = [];
    if (this.gameOverTimer !== null) {
      if (--this.gameOverTimer <= 0) this.restart(out);
      return out;
    }

    const p = this.body;
    this.stats.tick();
    p.speedShoes = this.stats.shoes > 0;
    const prevX = p.x;

    if (input.fly) {
      flyStep(p, input.p1);
      this.deathTimer = null;
    } else {
      this.objects.stepPlatforms([p, this.companion.body]);
      const prev = prevState(p);
      this.objects.focusLeader(p);
      const ev = stepPlayer(p, input.p1, this.world);
      if (ev.spindashReleased) this.cam.lag();
      if (ev.jumped) out.push({ type: 'jump' });
      for (const e of this.objects.interactLeader(p, prev, ev)) this.applyObjectEvent(e, out);
      if (!p.dead && p.y > this.level.deathY) this.kill(out);
    }
    this.objects.step();
    this.enemies.step({ map: this.level.map, target: p }, this.view);
    if (!input.fly) this.leaderVsEnemies(out);

    if (p.dead) {
      this.deathTimer = (this.deathTimer ?? 0) + 1;
      if (this.deathTimer >= GAME.respawnDelay) this.loseLife(out);
      return out;
    }

    this.cam.update(p);
    this.stepCompanion(input, prevX, out);
    this.eat.step(p, input.p1, this.objects.bowls);
    return out;
  }

  /** Daño a Arenita desde x (pinches; en la Fase 6, enemigos). */
  damage(fromX: number, out: GameEvent[] = []): GameEvent[] {
    const p = this.body;
    if (p.dead || p.hurt || !this.stats.vulnerable) return out;
    if (this.stats.shield) {
      this.stats.shield = false;
      out.push({ type: 'shieldLost' });
    } else if (this.stats.croquetas > 0) {
      this.objects.scatter(p.x, p.y, this.stats.croquetas);
      this.stats.croquetas = 0;
    } else {
      this.kill(out);
      return out;
    }
    hurtPlayer(p, fromX);
    this.stats.invulnerable = GAME.invulnerableFrames;
    this.eat.reset();
    out.push({ type: 'hurt' });
    return out;
  }

  private leaderVsEnemies(out: GameEvent[]): void {
    const p = this.body;
    if (p.dead) return;
    if (p.grounded) this.chain = 0;
    const c = this.enemies.touchLeader(p, this.stats.invincible > 0, this.view);
    for (const e of c.defeated) this.defeat(e, chainPoints(this.chain++), 'arenita', out);
    if (c.hurtFrom !== null) this.damage(c.hurtFrom, out);
  }

  private defeat(e: Enemy, points: number, by: 'arenita' | 'alaska' | 'ball', out: GameEvent[]): void {
    const { x, y } = e;
    this.enemies.defeat(e, points);
    this.stats.score += points;
    out.push({ type: 'enemy', x, y, points, by });
  }

  /** Alaska y la pelota contra los enemigos; el ladrido aturde. */
  private companionVsEnemies(out: GameEvent[]): void {
    const c = this.companion;
    const view = this.view;
    if (this.companionHitCooldown > 0) this.companionHitCooldown--;
    else if (c.mode !== 'respawn') {
      const hit = this.enemies.touchCompanion(c.body, c.canAttack, view);
      for (const e of hit.defeated) this.defeat(e, ENEMY.helperPoints, 'alaska', out);
      if (hit.hurtFrom !== null) {
        // Alaska nunca muere: rebota y sigue.
        hurtPlayer(c.body, hit.hurtFrom);
        this.companionHitCooldown = ENEMY.companionHitCooldown;
      }
    }
    const ball = c.ballEvent?.ball;
    if (ball?.hitsEnemies) {
      for (const e of this.enemies.touchBall(box(ball.x, ball.y, BALL.radius, BALL.radius), view)) this.defeat(e, ENEMY.helperPoints, 'ball', out);
    }
    if (this.lastCompanionEvents.barked) {
      const stunned = this.enemies.stunNear(c.body.x, c.body.y, COMPANION.barkRadius, view);
      out.push({ type: 'bark', stunned });
    }
  }

  private applyObjectEvent(e: ObjectEvent, out: GameEvent[]): void {
    out.push(e);
    let lives = 0;
    if (e.type === 'croqueta') lives = this.stats.addCroquetas(1);
    else if (e.type === 'monitor') lives = this.stats.applyMonitor(e.kind);
    else if (e.type === 'spikes') this.damage(e.x, out);
    for (let i = 0; i < lives; i++) out.push({ type: 'lifeUp' });
  }

  private kill(out: GameEvent[]): void {
    killPlayer(this.body);
    this.stats.shield = false;
    this.stats.invincible = this.stats.shoes = 0;
    this.eat.reset();
    this.deathTimer = 0;
    out.push({ type: 'death' });
  }

  private loseLife(out: GameEvent[]): void {
    this.deathTimer = null;
    this.stats.lives--;
    if (this.stats.lives <= 0) {
      this.gameOverTimer = GAME.gameOverFrames;
      out.push({ type: 'gameOver' });
      return;
    }
    this.stats.clearForRespawn();
    this.objects.reset();
    this.enemies.reset();
    this.chain = 0;
    const bowl = this.objects.checkpoint;
    if (bowl) this.placeAt(bowl.x + OBJ.bowl.respawnOffset, bowl.y - 1 - PHYS.standHeightRadius);
    else this.placeAt(this.level.start.x, this.level.start.y);
    out.push({ type: 'respawn' });
  }

  /** Vuelve a empezar el nivel de cero (fin del juego o R). */
  restart(out: GameEvent[] = []): void {
    this.gameOverTimer = null;
    this.deathTimer = null;
    this.stats = new PlayerStats();
    this.objects = new ObjectWorld(this.level.map, this.level.objects);
    this.enemies = new EnemyWorld(this.level.enemies);
    this.chain = 0;
    this.world = { map: this.objects.map, switchers: this.level.switchers };
    this.ballTriggers = this.makeBallTriggers();
    this.placeAt(this.level.start.x, this.level.start.y);
    out.push({ type: 'restart' });
  }

  private placeAt(x: number, y: number): void {
    this.body.reset(x, y);
    this.objects.focusLeader(this.body);
    stepPlayer(this.body, NO_INPUT, this.world);
    this.cam.snapTo(this.body);
    this.companion.reset(x - COMPANION_START_OFFSET, y);
    this.objects.focusCompanion(this.companion.body);
    stepPlayer(this.companion.body, NO_INPUT, this.world);
    this.eat.reset();
  }

  private stepCompanion(input: SessionInput, leaderPrevX: number, out: GameEvent[]): void {
    const a = this.companion.body;
    const view = this.view;
    const ctx: CompanionContext = {
      view,
      deathY: this.level.deathY,
      bossActive: false,
      chaseActive: false,
      weakEnemyNear: this.enemies.anyNear(a.x, a.y, COMPANION.barkRadius, view),
    };
    const prev = prevState(a);
    this.objects.focusCompanion(a);
    this.lastCompanionEvents = this.companion.step(this.body, input.p1, input.p2, ctx, this.world);
    if (this.companion.mode !== 'respawn') {
      this.objects.interactCompanion(a, prev, { ...noStepEvents, hitWall: a.pushing });
    }
    this.companionVsEnemies(out);
    const start = this.ballTriggers.check(leaderPrevX, this.body.x, this.ticks, {
      bossActive: ctx.bossActive,
      chaseActive: ctx.chaseActive,
      companionReady: this.companion.readyForBall,
    });
    if (start) this.companion.startBallEvent(ctx.view, this.body.facing);
  }

  private makeBallTriggers(): BallTriggers {
    return new BallTriggers(this.level.ballTriggers.map((x) => ({ x, fired: false })));
  }
}

/** Alaska no devuelve sus eventos físicos; para los resortes laterales alcanza con saber si empuja. */
const noStepEvents = {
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
