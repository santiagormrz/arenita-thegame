import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { ClassicCamera } from '../core/camera/ClassicCamera';
import { BallTriggers } from '../entities/companion/ballEvent';
import { Companion, type CompanionContext, type CompanionEvents } from '../entities/companion/Companion';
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
  | { type: 'jump' };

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
  world: PhysicsWorld;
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

    if (p.dead) {
      this.deathTimer = (this.deathTimer ?? 0) + 1;
      if (this.deathTimer >= GAME.respawnDelay) this.loseLife(out);
      return out;
    }

    this.cam.update(p);
    this.stepCompanion(input, prevX);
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

  private stepCompanion(input: SessionInput, leaderPrevX: number): void {
    const a = this.companion.body;
    const ctx: CompanionContext = { view: this.view, deathY: this.level.deathY, bossActive: false, chaseActive: false };
    const prev = prevState(a);
    this.objects.focusCompanion(a);
    this.lastCompanionEvents = this.companion.step(this.body, input.p1, input.p2, ctx, this.world);
    if (this.companion.mode !== 'respawn') {
      this.objects.interactCompanion(a, prev, { ...noStepEvents, hitWall: a.pushing });
    }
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
