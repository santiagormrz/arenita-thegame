import Phaser from 'phaser';
import { alaskaSheet } from '../art/sprites/alaska';
import { arenitaSheet } from '../art/sprites/arenita';
import { objectsSheet } from '../art/sprites/objects';
import { propsSheet } from '../art/sprites/props';
import { gameAudio, type GameAudio } from '../audio/audio';
import { chooseSong } from '../audio/musicChoice';
import type { SfxName } from '../audio/sfx';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH, MAX_STEPS_PER_FRAME, SIM_HZ } from '../config';
import { FixedStepLoop } from '../core/FixedStepLoop';
import { useWorldCamera } from '../core/scaling';
import { toPhysicsInput } from '../core/input/physicsInput';
import { services } from '../core/services';
import type { Ball } from '../entities/companion/Ball';
import { companionOverride } from '../entities/companion/companionAnim';
import { PlaySession, type GameEvent } from '../game/PlaySession';
import type { ArrivalEvent } from '../game/arrival';
import { specialStageFor } from '../game/special/entry';
import { DustFx } from '../game/fx/DustFx';
import { SHAKE } from '../game/fx/fxConstants';
import { ScreenShake } from '../game/fx/ScreenShake';
import type { SpecialSceneData } from './SpecialScene';
import { FIRST_LEVEL, levelEntry, SANDBOX_LEVEL, TUTORIAL_LEVEL } from '../levels/catalog';
import type { Level } from '../levels/Level';
import { buildSandboxLevel } from '../levels/sandbox';
import { loadTiledLevel } from '../levels/tiled/loadTiled';
import { zoneArt } from '../art/tiles/zones';
import { renderDeco } from '../ui/decoRenderer';
import { ParallaxBackground } from '../ui/parallax';
import { renderTerrain } from '../ui/terrainRenderer';
import { renderOcclusion } from '../ui/occlusionRenderer';
import { ShadowRenderer } from '../ui/shadowRenderer';
import { LightingRenderer } from '../ui/lightingRenderer';
import { ParticleRenderer } from '../ui/particleRenderer';
import { findLights, zoneLighting } from '../art/fx/zoneLighting';
import { AmbientParticles, ZONE_PARTICLES } from '../game/fx/ambientParticles';
import { Layer } from '../physics/collision/types';
import { WaterRenderer } from '../ui/waterRenderer';
import { SantiView } from '../ui/santiView';
import { TallyPanel } from '../ui/tallyPanel';
import { TALLY } from '../game/gameConstants';
import { nextLevel } from '../levels/catalog';
import { modeFromAngle } from '../physics/angles';
import { CharacterSprite } from '../ui/characterSprite';
import { Hud } from '../ui/hud';
import { renderCollisionMap } from '../ui/levelRenderer';
import { EnemyRenderer } from '../ui/enemyRenderer';
import { BossRenderer } from '../ui/bossRenderer';
import { BossHealthBar } from '../ui/bossHealthBar';
import { bossHealth } from '../game/bossHealth';
import { RivalView } from '../ui/rivalView';
import { TipBanner } from '../ui/tipBanner';
import { TipPrompt, tipHint, tipText } from '../game/tips';
import { DialogBox } from '../ui/dialogBox';
import { Cutscene } from '../game/cutscene';
import { CUTSCENES } from '../game/cutscenes';
import { ObjectRenderer } from '../ui/objectRenderer';
import { drawPhysicsDebug } from '../ui/physicsDebugDraw';
import { pixelText } from '../ui/text';
import { GameOverScreen, newRun, useContinue, type RunCarry } from '../game/run';
import { Menu, MenuRepeat } from '../game/menu';
import { recordClear } from '../game/save';
import { MenuView } from '../ui/menuView';
import { OptionsFlow } from '../ui/optionsFlow';
import { GameOverView } from '../ui/gameOverView';
import { TitleCard } from '../ui/titleCard';
import { reduceFlashes, STEADY_ALPHA } from '../ui/flashes';
import { SceneKey } from './keys';

const MODE_NAMES = ['PISO', 'PARED DER', 'TECHO', 'PARED IZQ'] as const;
/** Los carteles del tutorial esperan a que se vaya el cartel del acto (frames). */
const TIP_START_DELAY = 160;
const COMPANION_MODE_NAMES = { follow: 'SIGUE', player: 'JUGADOR 2', respawn: 'BOLSA', ball: 'PELOTA' } as const;

/** Posiciones de los adornos relativas al cuerpo (px) y ritmos de los efectos (frames). */
const FX = {
  bagY: -30,
  markY: -30,
  barkY: -32,
  bagSwayFrames: 24,
  /** Titileo de invulnerable tras recibir daño. */
  blinkFrames: 4,
  /** Estrellas de la invencibilidad: radio de la órbita y velocidad (rad/frame). */
  starRadius: 18,
  starSpeed: 0.12,
  /** Mitad del cuadro de objetos: los efectos centrados se bajan esto. */
  half: 16,
} as const;

/** Fundidos a negro al entrar y salir de un acto (ms). */
const ENTER_FADE_MS = 400;
const LEAVE_FADE_MS = 600;

/** Sonidos de la llegada a Santi. */
const ARRIVAL_SFX: Readonly<Partial<Record<ArrivalEvent, SfxName>>> = {
  serve: 'serve',
  crunch: 'crunch',
  tallyTick: 'tick',
  tallyDone: 'tallyDone',
};

/** Sonidos del jefe. */
const BOSS_SFX: Readonly<Partial<Record<Extract<GameEvent, { type: 'boss' }>['what'], SfxName>>> = {
  arrived: 'splash',
  fire: 'harpoon',
  stuck: 'harpoonStuck',
  hit: 'bossHit',
  blast: 'blast',
  defeated: 'blast',
  escaped: 'escape',
};

/** Qué sonido suena para cada evento. */
const EVENT_SFX: Readonly<Partial<Record<GameEvent['type'], SfxName>>> = {
  croqueta: 'croqueta',
  monitor: 'monitor',
  spring: 'spring',
  ramp: 'spring',
  bowl: 'crunch',
  hurt: 'hurt',
  death: 'death',
  lifeUp: 'lifeUp',
  shieldLost: 'shieldLost',
  enemy: 'pop',
  jump: 'jump',
  plank: 'creak',
  dazed: 'daze',
  splash: 'splash',
  bark: 'bark',
  horn: 'horn',
  gush: 'gush',
  tube: 'tube',
  tile: 'puddle',
  awning: 'awning',
  zipline: 'zipline',
  swing: 'swing',
  seesaw: 'awning',
  sand: 'sand',
  spray: 'gush',
  dog: 'woof',
  slipper: 'thud',
};

/** Sonidos de la pelota de Alaska. */
const BALL_SFX = { bounce: 'ballBounce', toss: 'ballToss', surprise: 'surprise' } as const satisfies Record<string, SfxName>;
/** Velocidad de rebote con la que el "boing" suena a todo volumen (px/frame). */
const BALL_LOUD_SPEED = 4;

/** Datos con los que arranca la escena. */
export interface GameSceneData {
  level?: string;
  /** La partida: puntaje, vidas y continues que vienen del acto anterior (o del título). */
  carry?: RunCarry;
}

/** Qué eventos sacuden la pantalla, y cuánto. */
function shakeFor(e: GameEvent): { power: number; frames: number } | null {
  if (e.type === 'hurt') return SHAKE.hurt;
  if (e.type === 'death') return SHAKE.death;
  if (e.type !== 'boss') return null;
  if (e.what === 'hit') return SHAKE.bossHit;
  if (e.what === 'blast') return SHAKE.bossBlast;
  if (e.what === 'defeated') return SHAKE.bossDefeated;
  return null;
}

/** Un nivel jugable: un acto de Tiled o el sandbox de pruebas. */
export class GameScene extends Phaser.Scene {
  private levelId = FIRST_LEVEL;
  /** La partida tal como estaba al empezar este acto (reiniciar el acto vuelve a esto). */
  private run: RunCarry = newRun();
  private pauseMenu: Menu | null = null;
  private options!: OptionsFlow;
  private menuView!: MenuView;
  private readonly repeat = new MenuRepeat();
  private gameOver: GameOverScreen | null = null;
  private gameOverView!: GameOverView;
  /** Pasos de la escena (sigue contando en la pausa, para los titileos de los menús). */
  private uiTicks = 0;
  private titleCard!: TitleCard;
  private santi: SantiView | null = null;
  private tally!: TallyPanel;
  private bossView!: BossRenderer;
  private bossBar!: BossHealthBar;
  private shadows: ShadowRenderer | null = null;
  private lighting: LightingRenderer | null = null;
  private particles: AmbientParticles | null = null;
  private particleView: ParticleRenderer | null = null;
  private rivalView!: RivalView;
  private dialog!: DialogBox;
  private tips!: TipBanner;
  private tipPrompt: TipPrompt | null = null;
  /** Escena del final de una zona (después de la tabla de puntaje). */
  private zoneOutro: Cutscene | null = null;
  private leaving = false;
  private loop!: FixedStepLoop;
  private session!: PlaySession;
  private audio!: GameAudio;

  private arenita!: CharacterSprite;
  private alaska!: CharacterSprite;
  private objectsView!: ObjectRenderer;
  private enemiesView!: EnemyRenderer;
  private hud!: Hud;
  private ballSprite!: Phaser.GameObjects.Image;
  private bagSprite!: Phaser.GameObjects.Image;
  private markSprite!: Phaser.GameObjects.Image;
  private barkText!: Phaser.GameObjects.BitmapText;
  private shieldSprite!: Phaser.GameObjects.Image;
  private stars: Phaser.GameObjects.Image[] = [];
  private debugGfx!: Phaser.GameObjects.Graphics;
  private backdrop: Phaser.GameObjects.TileSprite | null = null;
  private parallax: ParallaxBackground | null = null;
  private dazeStars: Phaser.GameObjects.Graphics | null = null;
  private water: WaterRenderer | null = null;
  private flyText!: Phaser.GameObjects.BitmapText;
  private readonly shake = new ScreenShake();
  /** Polvo de Arenita y de Alaska. */
  private dust: DustFx[] = [];
  private dustGfx!: Phaser.GameObjects.Graphics;
  private helpText!: Phaser.GameObjects.BitmapText;

  constructor() {
    super(SceneKey.Game);
  }

  init(data: GameSceneData): void {
    this.levelId = levelEntry(data.level ?? FIRST_LEVEL).id;
    this.run = data.carry ?? newRun();
    this.pauseMenu = null;
    this.gameOver = null;
    this.santi = null;
    this.leaving = false;
    this.zoneOutro = null;
    this.backdrop = null;
    this.dazeStars = null;
    this.parallax = null;
    this.water = null;
    this.stars = [];
    this.dust = [new DustFx(), new DustFx()];
  }

  create(): void {
    const level = this.loadLevel();
    this.session = new PlaySession(level);
    this.tipPrompt = level.tips && level.tips.length > 0 ? new TipPrompt(level.tips) : null;
    this.session.stats.score = this.run.score;
    this.session.stats.lives = this.run.lives;
    this.audio = gameAudio(this.sound instanceof Phaser.Sound.WebAudioSoundManager ? this.sound.context : null);
    this.options = new OptionsFlow((e) => {
      if (e.id === 'sfx') this.audio.play('menuMove');
    });
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.options.destroy());

    useWorldCamera(this).setBackgroundColor(BACKGROUND_COLOR);
    this.shadows = null;
    this.lighting = null;
    this.particles = null;
    this.particleView = null;
    if (level.art) {
      const art = zoneArt(level.art.zone);
      this.parallax = new ParallaxBackground(this, level.start.y - GAME_HEIGHT * 0.6, level.art.zone, level.art.act, level.map.width);
      renderTerrain(this, level.map, `terrain-${this.levelId}`, art.ground, -2);
      renderOcclusion(this, level.map, `occlusion-${this.levelId}`);
      this.shadows = new ShadowRenderer(this, (x, y) => level.map.isSolid(x, y, Layer.A, 'down'));
      const tileset = art.tileset();
      renderDeco(this, level.art, tileset);
      const light = zoneLighting(level.art.zone);
      if (light && level.art.tileset) this.lighting = new LightingRenderer(this, light, findLights(level.art.sprites, level.art.tileset, tileset.stamps, light.lamps));
      const kind = ZONE_PARTICLES[level.art.zone];
      if (kind) {
        this.particles = new AmbientParticles(kind, level.art.act);
        this.particleView = new ParticleRenderer(this, this.particles, (x, y) => level.map.isSolid(x, y, Layer.A, 'down'));
      }
      if (level.water.length > 0) this.water = new WaterRenderer(this, level.water);
    } else {
      this.backdrop = this.createBackdrop();
      renderCollisionMap(this, level.map, 'sandbox-tiles');
    }

    if (level.goal) this.santi = new SantiView(this, level.goal.x, level.goal.y);
    this.objectsView = new ObjectRenderer(this);
    this.enemiesView = new EnemyRenderer(this);
    this.bossView = new BossRenderer(this);
    this.rivalView = new RivalView(this);
    // Alaska va detrás de Arenita.
    this.alaska = new CharacterSprite(this, alaskaSheet(), this.session.companion.body, 'dog');
    this.arenita = new CharacterSprite(this, arenitaSheet(), this.session.body, 'cat');
    this.alaska.image.setDepth(1);
    this.arenita.image.setDepth(2);

    const props = propsSheet();
    const prop = (frame: string, depth: number) =>
      this.add
        .image(0, 0, props.key, frame)
        .setOrigin(props.originX / props.frameWidth, props.originY / props.frameHeight)
        .setDepth(depth)
        .setVisible(false);
    this.ballSprite = prop('ball0', 3);
    this.bagSprite = prop('bag0', 1);
    this.markSprite = prop('mark', 3);
    this.barkText = pixelText(this, 0, 0, '¡Guau!', 0xfff2c0).setOrigin(0.5, 1).setDepth(3).setVisible(false);

    const objects = objectsSheet();
    const effect = (frame: string) =>
      this.add
        .image(0, 0, objects.key, frame)
        .setOrigin(objects.originX / objects.frameWidth, objects.originY / objects.frameHeight)
        .setDepth(4)
        .setVisible(false);
    this.shieldSprite = effect('shield0');
    this.stars = [effect('star0'), effect('star1'), effect('star2')];
    this.debugGfx = this.add.graphics().setDepth(10);
    this.dustGfx = this.add.graphics().setDepth(2.5);

    this.hud = new Hud(this);
    this.bossBar = new BossHealthBar(this);
    this.tally = new TallyPanel(this, level.name);
    this.dialog = new DialogBox(this);
    this.tips = new TipBanner(this);
    this.titleCard = new TitleCard(this, level.name);
    this.helpText = pixelText(this, 4, GAME_HEIGHT - 26, '1 2 actos  0 sandbox  F2 vuelo  F4 jefe  R reiniciar', 0x8899bb)
      .setScrollFactor(0)
      .setDepth(20);
    this.menuView = new MenuView(this);
    this.gameOverView = new GameOverView(this);
    this.cameras.main.fadeIn(ENTER_FADE_MS, 0, 0, 0);
    this.flyText = pixelText(this, 4, GAME_HEIGHT - 12, 'Modo vuelo (salto = rápido)', 0x9cff9c).setScrollFactor(0).setDepth(20);

    this.loop = new FixedStepLoop(SIM_HZ, MAX_STEPS_PER_FRAME, () => this.step());
    this.renderState();
  }

  /** Después de comer, Arenita y Alaska festejan quietas al lado de Santi. */
  private celebrating(body: { grounded: boolean; gsp: number }): boolean {
    const a = this.session.arrival;
    return a !== null && (a.phase === 'pet' || a.phase === 'tally' || a.phase === 'done') && body.grounded && Math.abs(body.gsp) < 0.1;
  }

  /** Terminó la tabla: si la zona termina acá, primero su escena; después, al acto siguiente. */
  private finishLevel(): void {
    if (this.zoneOutro) return; // la escena ya está en curso: termina sola o con el salto
    this.saveClear();
    const outro = levelEntry(this.levelId).outro;
    if (outro) this.zoneOutro = new Cutscene(CUTSCENES[outro]);
    else this.leaveLevel();
  }

  /** El consejo del tutorial del tramo donde está Arenita (sin consejos en pausa, escenas ni al llegar). */
  private currentTip(): string | null {
    const s = this.session;
    const tip = this.tipPrompt?.current;
    if (!tip || this.pauseMenu || this.gameOver || s.cutscene || s.arrival) return null;
    return tipText(tip.id, services().input.players[0].bindings.keys, services().touch.active());
  }

  /** Anota el acto como terminado (desbloquea el siguiente) con su tiempo y puntaje. */
  private saveClear(): void {
    if (this.levelId === SANDBOX_LEVEL) return;
    const { profile } = services();
    recordClear(profile.data, this.levelId, this.session.elapsed, this.session.stats.score);
    profile.persist();
  }

  /** Terminó la tabla: al acto siguiente con la partida (o al título si era el último). */
  private leaveLevel(): void {
    const ending = levelEntry(this.levelId).ending === true;
    const special = this.levelId === SANDBOX_LEVEL || this.levelId === TUTORIAL_LEVEL ? null : specialStageFor(this.session.stats.croquetas, services().profile.data.ovillos);
    if (special !== null) {
      const { score, lives } = this.session.stats;
      const data: SpecialSceneData = { index: special, carry: { score, lives, continues: this.run.continues }, next: nextLevel(this.levelId), ending };
      this.fadeTo(() => this.scene.start(SceneKey.Special, data));
      return;
    }
    if (ending) {
      this.fadeTo(() => this.scene.start(SceneKey.Ending));
      return;
    }
    const next = nextLevel(this.levelId);
    if (!next) {
      this.toTitle();
      return;
    }
    // Lo del tutorial no cuenta: el primer acto arranca con la partida nueva.
    const { score, lives } = this.session.stats;
    const carry: RunCarry = this.levelId === TUTORIAL_LEVEL ? newRun() : { score, lives, continues: this.run.continues };
    this.fadeTo(() => this.scene.restart({ level: next, carry } satisfies GameSceneData));
  }

  private toTitle(): void {
    this.fadeTo(() => this.scene.start(SceneKey.Title));
  }

  private fadeTo(then: () => void): void {
    if (this.leaving) return;
    this.leaving = true;
    this.cameras.main.fadeOut(LEAVE_FADE_MS, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, then);
  }

  /** El tema que corresponde (zona, jefe, invencible, fin de acto, fin del juego) y la pausa. */
  private updateMusic(): void {
    const s = this.session;
    const boss = s.bossFight;
    this.audio.setDucked(this.pauseMenu !== null);
    this.audio.song(
      chooseSong({
        zone: s.level.art?.zone ?? 'costanera',
        gameOver: this.gameOver !== null,
        arrived: s.arrival !== null || this.zoneOutro !== null,
        bossActive: boss?.active ?? false,
        bossPhase: boss?.boss.phase ?? null,
        finalBoss: boss?.boss.kind === 'giantVacuum',
        invincible: s.stats.invincible,
      }),
    );
  }

  /** Pausa: seguir, reiniciar el acto, opciones o salir al título. */
  private stepPause(menu: Menu): void {
    const p1 = services().input.player(0);
    const confirm = p1.pressed('jump') || p1.pressed('pause');
    const nav = this.repeat.step({ up: p1.held('up'), down: p1.held('down'), left: p1.held('left'), right: p1.held('right') }, confirm);
    if (this.options.open) {
      this.options.step(nav);
      return;
    }
    const before = menu.cursor;
    const events = menu.step(nav);
    if (menu.cursor !== before) this.audio.play('menuMove');
    for (const e of events) {
      if (e.type !== 'select') continue;
      this.audio.play('menuSelect');
      if (e.id === 'resume') this.pauseMenu = null;
      else if (e.id === 'restart') this.fadeTo(() => this.scene.restart({ level: this.levelId, carry: this.run } satisfies GameSceneData));
      else if (e.id === 'options') this.options.start();
      else if (e.id === 'title') this.toTitle();
    }
  }

  private openPause(): void {
    this.repeat.reset();
    this.audio.play('menuSelect');
    this.pauseMenu = new Menu('Pausa', [
      { kind: 'action', id: 'resume', label: 'Seguir' },
      { kind: 'action', id: 'restart', label: 'Reiniciar el acto' },
      { kind: 'action', id: 'options', label: 'Opciones' },
      { kind: 'action', id: 'title', label: 'Salir al título' },
    ]);
  }

  /** Sin vidas: "¿Continuar?" (el acto de nuevo, con 3 vidas y puntaje en cero) o al título. */
  private stepGameOver(g: GameOverScreen): void {
    const p1 = services().input.player(0);
    const result = g.step(p1.pressed('jump') || p1.pressed('pause'));
    if (result === 'continue') {
      this.audio.play('menuSelect');
      this.fadeTo(() => this.scene.restart({ level: this.levelId, carry: useContinue(this.run) } satisfies GameSceneData));
    } else if (result === 'quit') this.toTitle();
  }

  /** El nivel del catálogo: el sandbox se arma por código; los actos vienen del .tmj precargado. */
  private loadLevel(): Level {
    if (this.levelId === SANDBOX_LEVEL) return buildSandboxLevel();
    const data: unknown = this.cache.json.get(this.levelId);
    if (data === undefined) {
      console.warn(`No se cargó ${this.levelId}; uso el sandbox.`);
      return buildSandboxLevel();
    }
    const { level, warnings } = loadTiledLevel(data, levelEntry(this.levelId).title);
    for (const w of warnings) console.warn(`${this.levelId}: ${w}`);
    return level;
  }

  override update(_time: number, delta: number): void {
    this.loop.advance(delta);
    this.renderState();
  }

  /** Un paso de simulación (1/60 s). */
  private step(): void {
    const { input, debug } = services();
    input.poll();
    this.uiTicks++;
    const p1 = input.player(0);
    if (debug.resetRequested) {
      debug.resetRequested = false;
      this.session.restart();
    }
    if (debug.bossRequested) {
      debug.bossRequested = false;
      this.session.warpToBoss();
    }
    this.updateMusic();
    if (this.leaving) return;
    if (this.gameOver) {
      this.stepGameOver(this.gameOver);
      return;
    }
    if (this.pauseMenu) {
      this.stepPause(this.pauseMenu);
      return;
    }
    if (p1.pressed('pause') && !this.zoneOutro) {
      this.openPause();
      return;
    }

    if (this.zoneOutro) {
      if (this.zoneOutro.step(p1.pressed('jump')).includes('done')) this.leaveLevel();
    }

    const s = this.session;
    // Tutorial: un cartel detiene el juego hasta que se lo cierra (el salto que lo cierra no salta).
    if (this.tipPrompt && !s.cutscene && !s.arrival && s.ticks >= TIP_START_DELAY) {
      const change = this.tipPrompt.step(s.body.x, p1.pressed('jump'));
      if (change) this.audio.play(change === 'opened' ? 'menuMove' : 'menuSelect');
      if (this.tipPrompt.current || change === 'closed') return;
    }
    const events = s.step({ p1: toPhysicsInput(p1), p2: toPhysicsInput(input.player(1)), fly: debug.fly });
    for (const e of events) {
      const name = EVENT_SFX[e.type];
      if (name) this.audio.play(name);
      if (e.type === 'croqueta') this.objectsView.sparkle(e.x, e.y);
      if (e.type === 'gameOver') this.gameOver = new GameOverScreen(this.run.continues);
      if (e.type === 'arrival') {
        const name = ARRIVAL_SFX[e.what];
        if (name) this.audio.play(name);
        if (e.what === 'finished') this.finishLevel();
      }
      if (e.type === 'boss') {
        const name = BOSS_SFX[e.what];
        if (name) this.audio.play(name);
      }
      const kick = shakeFor(e);
      if (kick) this.shake.kick(kick);
      if (e.type === 'race') this.audio.play(e.what === 'start' ? 'menuSelect' : 'escape');
      if (e.type === 'ball') this.audio.play(BALL_SFX[e.what], e.what === 'bounce' ? Math.min(1, e.speed / BALL_LOUD_SPEED) : 1);
    }

    this.shake.enabled = services().profile.data.options.screenShake;
    this.shake.step();
    this.particles?.step({ x: this.session.cam.x, y: this.session.cam.y, width: GAME_WIDTH, height: GAME_HEIGHT });
    this.dust[0]?.observe(s.body);
    this.dust[1]?.observe(s.companion.body);
    this.arenita.step(s.body, s.eating ? 'eat' : this.celebrating(s.body) ? 'celebrate' : null);
    // Alaska se sienta moviendo la cola mientras Arenita come, y después festeja.
    const alaskaSits = s.arrival?.phase === 'eat' && s.companion.body.grounded && Math.abs(s.companion.body.gsp) < 0.1;
    this.alaska.step(s.companion.body, companionOverride(s.companion) ?? (alaskaSits ? 'eat' : this.celebrating(s.companion.body) ? 'celebrate' : null));
  }

  /** Nubecitas de polvo: círculos claros que crecen y se desvanecen. */
  private renderDust(): void {
    const g = this.dustGfx.clear();
    for (const d of this.dust)
      for (const p of d.puffs) {
        const { radius, alpha } = DustFx.look(p);
        const x = Math.round(p.x);
        const y = Math.round(p.y - radius / 2);
        // Borde oscuro para que se vea también sobre pisos claros.
        g.fillStyle(0x5a4a44, alpha * 0.7).fillCircle(x, y, radius + 1);
        g.fillStyle(0xfff6e8, alpha).fillCircle(x, y, radius);
      }
  }

  /** Mareada: tres estrellitas girando sobre la cabeza de Arenita. */
  private renderDaze(x: number, y: number, dazed: number, ticks: number): void {
    this.dazeStars ??= this.add.graphics().setDepth(4);
    const g = this.dazeStars.clear();
    if (dazed <= 0) return;
    for (let i = 0; i < 3; i++) {
      const a = ticks * 0.15 + (i * Math.PI * 2) / 3;
      const sx = Math.round(x + Math.cos(a) * 9);
      const sy = Math.round(y + Math.sin(a) * 3);
      g.fillStyle(Math.sin(a) > 0 ? 0xffe066 : 0xc8a040, 1).fillRect(sx - 1, sy, 3, 1).fillRect(sx, sy - 1, 1, 3);
    }
  }

  private renderState(): void {
    const { debug } = services();
    const s = this.session;
    const p = s.body;
    const camX = Math.round(s.cam.x);
    const camY = Math.round(s.cam.y);
    const shake = this.shake.offset;
    this.cameras.main.setScroll(camX + shake.x, camY + shake.y);
    this.renderDust();
    this.backdrop?.setTilePosition(Math.floor(camX * 0.25), Math.floor(camY * 0.25));
    this.parallax?.update(camX + (s.bossFight?.boss.travelled ?? 0), camY);
    this.water?.render(s.objects, s.ticks, { x: camX, y: camY, width: GAME_WIDTH, height: GAME_HEIGHT });
    this.titleCard.render(s.ticks);
    this.helpText.setVisible(debug.visible && !s.cutscene && !this.zoneOutro);

    const companion = s.companion.mode === 'respawn' ? null : s.companion.body;
    this.shadows?.render([s.gameOverTimer === null ? p : null, companion, s.rival?.body ?? null], s.enemies.enemies, { x: camX, y: camY, width: GAME_WIDTH, height: GAME_HEIGHT });
    this.lighting?.render({ x: camX, y: camY, width: GAME_WIDTH, height: GAME_HEIGHT });
    this.particleView?.render();
    this.objectsView.render(s.objects, s.ticks);
    this.enemiesView.render(s.enemies, s.ticks);
    const steady = reduceFlashes();
    const hurt = s.stats.invulnerable > 0;
    const blink = hurt && !steady && Math.floor(s.ticks / FX.blinkFrames) % 2 === 0;
    this.arenita.image.setVisible(!blink && s.gameOverTimer === null).setAlpha(hurt && steady ? STEADY_ALPHA : 1);
    this.arenita.render(p.x, p.y, p.underwater, p.hanging ? p.hangGrip : null);
    this.renderDaze(p.x, p.y - p.heightRadius - 6, s.dazed, s.ticks);
    this.renderEffects();
    this.renderCompanion();
    this.hud.render(s.stats, s.ticks, s.elapsed, TALLY.timeWarnFrames);
    this.santi?.render(s.arrival, p.x, s.ticks);
    this.tally.render(this.zoneOutro ? null : s.arrival, s.stats.score, s.ticks);
    this.bossView.render(s.bossFight?.boss ?? null, s.ticks);
    this.bossBar.render(this.gameOver ? null : bossHealth(s.bossFight?.boss ?? null), s.ticks);
    this.rivalView.render(s.rival, s.ticks);
    this.dialog.render(this.zoneOutro ?? s.cutscene, s.ticks);
    this.tips.render(this.currentTip(), tipHint(services().input.players[0].bindings.keys, services().touch.active()), this.tipPrompt?.canClose === true, this.uiTicks);

    this.hud.setVisible(!this.gameOver);
    const pauseFooter = this.options.open ? this.options.footer : '';
    this.menuView.render(this.pauseMenu ? (this.options.open ? this.options.menu : this.pauseMenu) : null, this.uiTicks, pauseFooter);
    this.gameOverView.render(this.gameOver, this.uiTicks);
    this.flyText.setVisible(debug.fly);
    this.debugGfx.setVisible(debug.visible);
    if (debug.visible) drawPhysicsDebug(this.debugGfx, p, s.level.switchers);

    const v = this.arenita.view;
    debug.lines = [
      `ESTADO ${this.stateName()}`,
      `X ${p.x.toFixed(1)} Y ${p.y.toFixed(1)}`,
      `GSP ${p.gsp.toFixed(2)}`,
      `XSP ${p.xsp.toFixed(2)} YSP ${p.ysp.toFixed(2)}`,
      `ANG ${p.angle.toFixed(1)} ${p.grounded ? MODE_NAMES[modeFromAngle(p.angle)] : ''}`,
      `CAPA ${p.layer === 0 ? 'A' : 'B'}  LOCK ${p.controlLock}`,
      `ANIM ${v.animation} ${v.frame}`,
      `ALASKA ${COMPANION_MODE_NAMES[s.companion.mode]} ${this.alaska.view.animation}`,
      `  X ${s.companion.body.x.toFixed(0)} Y ${s.companion.body.y.toFixed(0)}`,
      `TAZON ${s.objects.checkpoint ? s.objects.checkpoint.x : '-'}  COMBO ${s.chain}`,
      p.spindashing ? `CARGA ${p.spinrev.toFixed(2)}` : `TICK ${s.ticks}`,
    ];
  }

  private stateName(): string {
    const p = this.session.body;
    if (services().debug.fly) return 'VUELO';
    if (p.dead) return 'MUERTA';
    if (p.hurt) return 'HERIDA';
    if (this.session.eating) return 'COME';
    if (p.spindashing) return 'SPIN DASH';
    if (!p.grounded) return p.jumping ? 'SALTO' : p.sprung ? 'RESORTE' : 'AIRE';
    if (p.rolling) return 'RODANDO';
    if (p.skidding) return 'DERRAPE';
    if (p.pushing) return 'EMPUJA';
    if (p.balancing) return 'BORDE';
    if (p.crouching) return 'AGACHADA';
    if (p.lookingUp) return 'MIRA ARRIBA';
    return p.gsp === 0 ? 'QUIETA' : 'CORRE';
  }

  /** Collar escudo y estrellas de invencibilidad alrededor de Arenita. */
  private renderEffects(): void {
    const s = this.session;
    const p = s.body;
    const x = Math.floor(p.x);
    const y = Math.floor(p.y) + FX.half;
    const alive = !p.dead && s.gameOverTimer === null;
    this.shieldSprite
      .setVisible(alive && s.stats.shield)
      .setFrame(`shield${Math.floor(s.ticks / 4) % 2}`)
      .setPosition(x, y);
    const invincible = alive && s.stats.invincible > 0;
    this.stars.forEach((star, i) => {
      const a = s.ticks * FX.starSpeed + (i * Math.PI * 2) / this.stars.length;
      star
        .setVisible(invincible)
        .setFrame(`star${(Math.floor(s.ticks / 4) + i) % 3}`)
        .setPosition(Math.round(x + Math.cos(a) * FX.starRadius), Math.round(y + Math.sin(a) * FX.starRadius));
    });
  }

  private renderCompanion(): void {
    const c = this.session.companion;
    const a = c.body;
    this.alaska.render(a.x, a.y, a.underwater, a.hanging ? a.hangGrip : null);
    const ax = Math.floor(a.x);
    const ay = Math.floor(a.y);

    const ball: Ball | null = c.ballEvent?.ball ?? c.looseBall;
    this.ballSprite.setVisible(ball !== null);
    if (ball) {
      this.ballSprite.setPosition(Math.floor(ball.x), Math.floor(ball.y)).setRotation((-ball.spin * Math.PI) / 180);
    }

    const parachute = c.mode === 'respawn';
    this.bagSprite.setVisible(parachute);
    if (parachute) {
      const sway = Math.floor(this.session.ticks / FX.bagSwayFrames) % 2;
      this.bagSprite.setFrame(`bag${sway}`).setPosition(ax, ay + FX.bagY);
    }

    const surprised = c.ballEvent?.phase === 'surprise';
    this.markSprite.setVisible(surprised).setPosition(ax, ay + FX.markY);
    this.barkText.setVisible(c.barkTimer > 0).setPosition(ax, ay + FX.barkY);
  }

  /** Fondo cuadriculado lejano (parallax) para percibir la velocidad. */
  private createBackdrop(): Phaser.GameObjects.TileSprite {
    const key = 'sandbox-backdrop';
    if (!this.textures.exists(key)) {
      const g = this.make.graphics({}, false);
      g.fillStyle(0x161628, 1).fillRect(0, 0, 64, 64);
      g.fillStyle(0x1c1c34, 1).fillRect(0, 0, 32, 32).fillRect(32, 32, 32, 32);
      g.generateTexture(key, 64, 64);
      g.destroy();
    }
    return this.add.tileSprite(0, 0, GAME_WIDTH, GAME_HEIGHT, key).setOrigin(0, 0).setScrollFactor(0);
  }
}
