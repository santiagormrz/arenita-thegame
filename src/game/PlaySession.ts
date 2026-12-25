import { GAME_HEIGHT, GAME_WIDTH } from '../config';
import { ClassicCamera } from '../core/camera/ClassicCamera';
import { BallTriggers } from '../entities/companion/ballEvent';
import { Companion, type CompanionContext, type CompanionEvents } from '../entities/companion/Companion';
import { COMPANION } from '../entities/companion/companionConstants';
import { BALL } from '../entities/companion/ballConstants';
import { ENEMY } from '../entities/enemies/enemyConstants';
import { settleEnemies } from '../entities/enemies/settle';
import { EnemyWorld } from '../entities/enemies/EnemyWorld';
import { chainPoints } from '../entities/enemies/scoring';
import type { Enemy } from '../entities/enemies/types';
import { box, touchBox } from '../objects/geometry';
import type { Level } from '../levels/Level';
import { OBJ } from '../objects/objectConstants';
import { ObjectWorld, prevState, type ObjectEvent } from '../objects/ObjectWorld';
import { PHYS } from '../physics/constants';
import { NO_INPUT, PlayerBody, type PhysicsInput } from '../physics/player/PlayerBody';
import { flyStep, hurtPlayer, killPlayer, stepPlayer, type PhysicsWorld } from '../physics/player/playerPhysics';
import { updateWater, waterSurfaceAt } from '../physics/player/water';
import { ARRIVAL, Arrival, type ArrivalEvent } from './arrival';
import { BOSS } from '../entities/bosses/bossConstants';
import { BOSS_CUTSCENES, BossFight } from './bossFight';
import { Cutscene } from './cutscene';
import { Rival } from './rival';
import { CUTSCENES, type CutsceneId } from './cutscenes';
import { EatTracker } from './eating';
import { GAME, TALLY } from './gameConstants';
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
  /** El chirrido de una chicharra la mareó. */
  | { type: 'dazed' }
  /** Un enemigo eliminado, por quién y cuántos puntos dio. */
  | { type: 'enemy'; x: number; y: number; points: number; by: 'arenita' | 'alaska' | 'ball' }
  | { type: 'bark'; stunned: number }
  /** La pelota de Alaska: picó (con su velocidad), Alaska la revoleó, o se sorprendió. */
  | { type: 'ball'; what: 'bounce' | 'toss' | 'surprise'; speed: number }
  /** Alguien entró o salió del agua: salpicadura en la superficie. */
  | { type: 'splash'; x: number; y: number }
  /** Llegó a Santi (se corta el control) y lo que pasa durante la llegada. */
  | { type: 'goal' }
  | { type: 'arrival'; what: ArrivalEvent }
  | { type: 'timeOver' }
  /** El jefe: se cerró la arena, entró, disparó, recibió un golpe, explotó, se fue. */
  | { type: 'boss'; what: 'start' | 'arrived' | 'fire' | 'stuck' | 'hit' | 'defeated' | 'blast' | 'escaped'; x: number; y: number }
  /** Empezó (id) o terminó (null) una escena corta. */
  | { type: 'cutscene'; id: CutsceneId | null }
  /** La carrera contra El Jefe: largó, o él llegó primero. */
  | { type: 'race'; what: 'start' | 'lost' };

export interface SessionInput {
  p1: PhysicsInput;
  p2: PhysicsInput;
  /** Modo vuelo (debug): sin colisiones ni objetos. */
  fly: boolean;
}

/** Llegada: velocidad máxima al acomodarse, cuánto tira hacia el lugar y cuánto frena (px/frame). */
const ARRIVAL_WALK = 2.5;
const ARRIVAL_PULL = 0.06;
const ARRIVAL_BRAKE = 0.35;

/** Lleva a un personaje caminando hasta `x` y lo deja quieto mirando a la derecha. Devuelve si llegó. */
function walkTo(p: PlayerBody, x: number): boolean {
  if (!p.grounded) return false;
  p.rolling = false;
  const dx = x - p.x;
  const target = Math.max(-ARRIVAL_WALK, Math.min(ARRIVAL_WALK, dx * ARRIVAL_PULL));
  p.gsp += Math.max(-ARRIVAL_BRAKE, Math.min(ARRIVAL_BRAKE, target - p.gsp));
  if (Math.abs(dx) < 2 && Math.abs(p.gsp) < 0.2) {
    p.gsp = 0;
    p.facing = 1;
    return true;
  }
  if (Math.abs(p.gsp) > 0.05) p.facing = p.gsp > 0 ? 1 : -1;
  return false;
}

/** F4 deja a Arenita esto antes de la arena del jefe (px). */
const BOSS_WARP_BACK = 120;

/** Los sonidos de objetos (bocinas, chorros) se oyen hasta esto fuera de la pantalla (px). */
const NEAR_VIEW = 96;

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
  /** Tiempo del acto (frames). Se frena al llegar a Santi. */
  elapsed = 0;
  /** La llegada a Santi (null mientras se juega). */
  arrival: Arrival | null = null;
  private timeOver = false;
  /** El jefe del acto (si hay). */
  bossFight: BossFight | null;
  /** Escena corta en curso: los personajes no reciben entrada. */
  cutscene: Cutscene | null = null;
  cutsceneId: CutsceneId | null = null;
  private bossWasEscaping = false;
  private companionBossCooldown = 0;
  /** La carrera contra El Jefe de la banda (si el acto tiene). */
  rival: Rival | null = null;

  constructor(readonly level: Level) {
    this.objects = new ObjectWorld(level.map, level.objects, level.water);
    this.enemies = new EnemyWorld(settleEnemies(level.enemies, level.map));
    this.world = { map: this.objects.map, switchers: level.switchers };
    this.body = new PlayerBody(level.start.x, level.start.y);
    this.companion = new Companion(level.start.x - COMPANION_START_OFFSET, level.start.y);
    this.cam = new ClassicCamera(GAME_WIDTH, GAME_HEIGHT, { ...level.bounds });
    this.bossFight = level.boss ? new BossFight(level.boss) : null;
    this.ballTriggers = this.makeBallTriggers();
    this.rival = this.makeRival();
    this.placeAt(level.start.x, level.start.y);
  }

  private makeRival(): Rival | null {
    const r = this.level.race;
    const goal = this.level.goal;
    if (!r || !goal) return null;
    return new Rival(r.x, r.y - PHYS.standHeightRadius - 1, goal.x - ARRIVAL.reach);
  }

  /** La carrera: la escena del desafío al empezar, largar al terminar y correrla. */
  private stepRace(out: GameEvent[]): void {
    const r = this.rival;
    if (!r) return;
    if (r.state === 'waiting') {
      if (!this.cutscene && !this.raceIntroShown) {
        this.raceIntroShown = true;
        this.startCutscene('techosRace', out);
      } else if (!this.cutscene) {
        r.start();
        out.push({ type: 'race', what: 'start' });
      }
    }
    const wasRunning = r.state === 'running';
    r.step({ map: this.level.map, switchers: this.level.switchers }, this.body.x, this.level.deathY);
    if (wasRunning && r.won) out.push({ type: 'race', what: 'lost' });
  }

  private raceIntroShown = false;

  get view(): CompanionContext['view'] {
    return { x: this.cam.x, y: this.cam.y, w: GAME_WIDTH, h: GAME_HEIGHT };
  }

  get eating(): boolean {
    return this.eat.eating || this.arrival?.phase === 'eat';
  }

  /** Frames que le quedan mareada (sin control) por el chirrido de una chicharra. */
  dazed = 0;

  step(input: SessionInput): GameEvent[] {
    this.ticks++;
    const out: GameEvent[] = [];
    if (this.gameOverTimer !== null) {
      if (--this.gameOverTimer <= 0) this.restart(out);
      return out;
    }

    if (this.arrival) return this.stepArrival(this.arrival, input, out);
    if (this.cutscene) input = this.stepCutscene(this.cutscene, input, out);
    // Mareada por el chirrido de una chicharra: sigue con su envión, pero sin control.
    if (this.dazed > 0) {
      this.dazed--;
      input = { ...input, p1: NO_INPUT };
    }

    const p = this.body;
    this.stats.tick();
    p.speedShoes = this.stats.shoes > 0;
    const prevX = p.x;

    if (input.fly) {
      flyStep(p, input.p1);
      this.deathTimer = null;
    } else {
      for (const e of this.objects.stepPlatforms([p, this.companion.body])) out.push(e);
      const prev = prevState(p);
      this.objects.focusLeader(p);
      const ev = stepPlayer(p, input.p1, this.world);
      this.bossFight?.carry(p);
      this.bossFight?.pull(p);
      this.bossFight?.confine(p, this.cam.bounds);
      if (ev.spindashReleased) this.cam.lag();
      if (ev.jumped) out.push({ type: 'jump' });
      this.splash(p, out);
      for (const e of this.objects.interactLeader(p, prev, ev)) this.applyObjectEvent(e, out);
      if (!p.dead && p.y > this.level.deathY) this.kill(out);
    }
    // Bocinas y chorros: solo los que están cerca de la pantalla.
    for (const e of this.objects.step()) if (this.nearView(e)) out.push(e);
    this.enemies.step({ map: this.level.map, target: p }, this.view);
    if (!input.fly) this.leaderVsEnemies(out);
    this.stepBoss(input.fly, out);
    this.stepRace(out);

    if (p.dead) {
      this.deathTimer = (this.deathTimer ?? 0) + 1;
      if (this.deathTimer >= GAME.respawnDelay) this.loseLife(out);
      return out;
    }

    this.cam.update(p);
    if (this.bossFight?.updateArena(p.x, this.cam.x, this.cam.bounds)) {
      out.push({ type: 'boss', what: 'start', x: this.bossFight.boss.x, y: this.bossFight.boss.y });
    }
    this.stepCompanion(input, prevX, out);
    this.eat.step(p, input.p1, this.objects.bowls);
    if (!input.fly && !this.cutscene) this.checkClock(out);
    return out;
  }

  /** Corre el reloj, mata al pasarse del límite y detecta la llegada a Santi. */
  private checkClock(out: GameEvent[]): void {
    const p = this.body;
    const goal = this.level.goal;
    if (goal && p.x >= goal.x - ARRIVAL.reach && !p.hurt) {
      const r = this.rival;
      r?.lose();
      this.arrival = new Arrival(goal.x, goal.y, this.elapsed, this.stats.croquetas, r !== null, r && !r.won ? TALLY.raceBonus : 0);
      this.stats.invincible = this.stats.shoes = 0;
      this.eat.reset();
      out.push({ type: 'goal' });
      return;
    }
    this.elapsed++;
    if (this.elapsed >= TALLY.timeLimitFrames) {
      this.timeOver = true;
      out.push({ type: 'timeOver' });
      this.kill(out);
    }
  }

  /** Durante la llegada: Arenita camina sola hasta su lugar, Alaska la sigue y se cuenta la tabla. */
  private stepArrival(a: Arrival, input: SessionInput, out: GameEvent[]): GameEvent[] {
    const p = this.body;
    const prevX = p.x;
    this.objects.stepPlatforms([p, this.companion.body]);
    this.objects.focusLeader(p);
    const stopped = walkTo(p, a.stopX);
    stepPlayer(p, NO_INPUT, this.world);
    this.objects.step();
    this.enemies.step({ map: this.level.map, target: p }, this.view);
    this.cam.update(p);
    // Alaska se acomoda al lado de Arenita (si está cayendo en la bolsa, que termine de bajar).
    const c = this.companion;
    if (c.mode === 'respawn') this.stepCompanion({ ...input, p1: NO_INPUT, p2: NO_INPUT }, prevX, out);
    else {
      this.objects.focusCompanion(c.body);
      walkTo(c.body, a.stopX - ARRIVAL.companionGap);
      stepPlayer(c.body, NO_INPUT, this.world);
    }

    const r = a.step(stopped || (a.phase !== 'brake' && p.grounded), input.p1.jumpPressed);
    this.stats.score += r.points;
    for (const what of r.events) out.push({ type: 'arrival', what });
    return out;
  }

  /** Entrar o salir del agua cambia la física y salpica. */
  private splash(p: PlayerBody, out: GameEvent[]): void {
    if (updateWater(p, this.level.water) === null) return;
    out.push({ type: 'splash', x: p.x, y: waterSurfaceAt(this.level.water, p.x) ?? p.y });
  }

  private nearView(e: ObjectEvent): boolean {
    if (!('x' in e) || !('y' in e)) return true;
    const v = this.view;
    return e.x > v.x - NEAR_VIEW && e.x < v.x + v.w + NEAR_VIEW && e.y > v.y - NEAR_VIEW && e.y < v.y + v.h + NEAR_VIEW;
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
    if (this.dazed === 0 && this.stats.invincible === 0 && !p.hurt && this.enemies.dazes(touchBox(p), this.view)) {
      this.dazed = ENEMY.cicada.dazeFrames;
      out.push({ type: 'dazed' });
    }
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
    else if (e.type === 'spikes' || e.type === 'car') this.damage(e.x, out);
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
    if (this.timeOver) {
      this.timeOver = false;
      this.elapsed = 0;
    }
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
    this.dazed = 0;
    this.endCutscene(out);
    this.bossFight?.reset(this.cam.bounds);
    this.bossWasEscaping = false;
    const bowl = this.objects.checkpoint;
    if (bowl) this.placeAt(bowl.x + OBJ.bowl.respawnOffset, bowl.y - 1 - PHYS.standHeightRadius);
    else this.placeAt(this.level.start.x, this.level.start.y);
    out.push({ type: 'respawn' });
  }

  /** Vuelve a empezar el nivel de cero (fin del juego o R). */
  restart(out: GameEvent[] = []): void {
    this.gameOverTimer = null;
    this.deathTimer = null;
    this.elapsed = 0;
    this.arrival = null;
    this.timeOver = false;
    this.stats = new PlayerStats();
    this.objects = new ObjectWorld(this.level.map, this.level.objects, this.level.water);
    this.enemies = new EnemyWorld(settleEnemies(this.level.enemies, this.level.map));
    this.chain = 0;
    this.dazed = 0;
    this.cutscene = null;
    this.cutsceneId = null;
    this.cam.bounds = { ...this.level.bounds };
    this.bossFight = this.level.boss ? new BossFight(this.level.boss) : null;
    this.bossWasEscaping = false;
    this.world = { map: this.objects.map, switchers: this.level.switchers };
    this.ballTriggers = this.makeBallTriggers();
    this.rival = this.makeRival();
    this.raceIntroShown = false;
    this.placeAt(this.level.start.x, this.level.start.y);
    out.push({ type: 'restart' });
  }

  /** Atajo de prueba (F4): Arenita y Alaska aparecen un poco antes de la arena del jefe. */
  warpToBoss(): void {
    const b = this.level.boss;
    if (!b || this.arrival || this.bossFight?.won) return;
    this.endCutscene([]);
    this.bossFight?.reset(this.cam.bounds);
    this.placeAt(b.x0 - BOSS_WARP_BACK, b.floor - 1 - PHYS.standHeightRadius);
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
      bossActive: this.bossFight?.active ?? false,
      chaseActive: this.bossFight?.chasing ?? false,
      weakEnemyNear: this.enemies.anyNear(a.x, a.y, COMPANION.barkRadius, view),
    };
    const prev = prevState(a);
    this.objects.focusCompanion(a);
    this.lastCompanionEvents = this.companion.step(this.body, input.p1, input.p2, ctx, this.world);
    if (this.companion.mode !== 'respawn') {
      this.bossFight?.carry(a);
      this.bossFight?.pull(a);
      this.bossFight?.confine(a, this.cam.bounds);
    }
    if (this.companion.mode !== 'respawn') {
      this.splash(a, out);
      // Alaska también junta croquetas (suman a las de Arenita); lo demás que toca no hace ruido.
      for (const e of this.objects.interactCompanion(a, prev, { ...noStepEvents, hitWall: a.pushing })) if (e.type === 'croqueta') this.applyObjectEvent(e, out);
    }
    this.ballEvents(out);
    this.companionVsEnemies(out);
    this.companionVsBoss(out);
    const start = this.ballTriggers.check(leaderPrevX, this.body.x, this.ticks, {
      bossActive: ctx.bossActive,
      chaseActive: ctx.chaseActive,
      companionReady: this.companion.readyForBall,
    });
    if (start) this.companion.startBallEvent(ctx.view, this.body.facing);
  }

  private ballEvents(out: GameEvent[]): void {
    const c = this.companion;
    const ev = c.ballEvent;
    const ball = ev?.ball ?? c.looseBall;
    if (ball && ball.bounced > 0) out.push({ type: 'ball', what: 'bounce', speed: ball.bounced });
    if (ev?.tossed) out.push({ type: 'ball', what: 'toss', speed: 0 });
    if (ev?.surprised) out.push({ type: 'ball', what: 'surprise', speed: 0 });
  }

  /** Empieza una escena corta (los personajes quedan sin control hasta que termine). */
  startCutscene(id: CutsceneId, out: GameEvent[] = []): void {
    this.cutscene = new Cutscene(CUTSCENES[id]);
    this.cutsceneId = id;
    out.push({ type: 'cutscene', id });
  }

  private endCutscene(out: GameEvent[]): void {
    if (!this.cutscene) return;
    this.cutscene = null;
    this.cutsceneId = null;
    out.push({ type: 'cutscene', id: null });
  }

  /** Avanza la escena con el salto de cualquiera de los dos jugadores; los personajes, quietos. */
  private stepCutscene(c: Cutscene, input: SessionInput, out: GameEvent[]): SessionInput {
    const id = this.cutsceneId;
    if (c.step(input.p1.jumpPressed || input.p2.jumpPressed).includes('done')) {
      this.endCutscene(out);
      if (this.bossFight && id === BOSS_CUTSCENES[this.bossFight.spec.kind].intro) this.bossFight.boss.fight();
    }
    return { ...input, p1: NO_INPUT, p2: NO_INPUT };
  }

  /** El jefe: avanza, choca con Arenita, explota y se escapa. */
  private stepBoss(fly: boolean, out: GameEvent[]): void {
    const f = this.bossFight;
    if (!f) return;
    const b = f.boss;
    for (const e of f.step(this.body, this.cam.bounds)) {
      if (e.type === 'arrived') {
        out.push({ type: 'boss', what: 'arrived', x: b.x, y: b.y });
        this.startCutscene(BOSS_CUTSCENES[f.spec.kind].intro, out);
      } else if (e.type === 'blast') {
        this.enemies.poofs.acquire().start(e.x, e.y);
        out.push({ type: 'boss', what: 'blast', x: e.x, y: e.y });
      } else if (e.type === 'escaped') out.push({ type: 'boss', what: 'escaped', x: b.x, y: b.y });
      else out.push({ type: 'boss', what: e.type, x: e.x, y: e.y });
    }
    // Cuando empieza a escaparse, dice lo suyo.
    const escaping = b.phase === 'escape';
    if (escaping && !this.bossWasEscaping) this.startCutscene(BOSS_CUTSCENES[f.spec.kind].outro, out);
    this.bossWasEscaping = escaping;
    if (fly) return;
    const p = this.body;
    const attacking = p.rolling || p.jumping || p.spindashing || this.stats.invincible > 0;
    const c = f.touch(p, attacking, this.stats.invincible > 0);
    if (c.hit) this.bossHit(c.defeated, 'arenita', out);
    if (c.hurtFrom !== null) this.damage(c.hurtFrom, out);
  }

  private bossHit(defeated: boolean, _by: 'arenita' | 'alaska', out: GameEvent[]): void {
    const b = this.bossFight?.boss;
    if (!b) return;
    out.push({ type: 'boss', what: 'hit', x: b.pilotX, y: b.pilotY });
    if (!defeated) return;
    this.stats.score += BOSS.points;
    this.enemies.popups.acquire().start(b.pilotX, b.pilotY - 16, BOSS.points);
    out.push({ type: 'boss', what: 'defeated', x: b.pilotX, y: b.pilotY });
  }

  /** Alaska también le pega al jefe con su salto (con una pausa entre golpes); el casco la hace rebotar. */
  private companionVsBoss(out: GameEvent[]): void {
    const f = this.bossFight;
    const c = this.companion;
    if (!f || c.mode === 'respawn' || this.companionBossCooldown > 0) {
      if (this.companionBossCooldown > 0) this.companionBossCooldown--;
      return;
    }
    const hit = f.touch(c.body, c.canAttack, false);
    if (hit.hit) {
      this.companionBossCooldown = BOSS.companionHitCooldown;
      this.bossHit(hit.defeated, 'alaska', out);
    }
    if (hit.hurtFrom !== null) {
      hurtPlayer(c.body, hit.hurtFrom);
      this.companionBossCooldown = ENEMY.companionHitCooldown;
    }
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
