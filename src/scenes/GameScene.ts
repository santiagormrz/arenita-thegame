import Phaser from 'phaser';
import { alaskaSheet } from '../art/sprites/alaska';
import { arenitaSheet } from '../art/sprites/arenita';
import { objectsSheet } from '../art/sprites/objects';
import { propsSheet } from '../art/sprites/props';
import { Sfx, type SfxName } from '../audio/sfx';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH, MAX_STEPS_PER_FRAME, SIM_HZ } from '../config';
import { FixedStepLoop } from '../core/FixedStepLoop';
import { useWorldCamera } from '../core/scaling';
import { toPhysicsInput } from '../core/input/physicsInput';
import { services } from '../core/services';
import type { Ball } from '../entities/companion/Ball';
import { companionOverride } from '../entities/companion/companionAnim';
import { PlaySession, type GameEvent } from '../game/PlaySession';
import type { ArrivalEvent } from '../game/arrival';
import { FIRST_LEVEL, levelEntry, SANDBOX_LEVEL } from '../levels/catalog';
import type { Level } from '../levels/Level';
import { buildSandboxLevel } from '../levels/sandbox';
import { loadTiledLevel } from '../levels/tiled/loadTiled';
import { zoneArt } from '../art/tiles/zones';
import { renderDeco } from '../ui/decoRenderer';
import { ParallaxBackground } from '../ui/parallax';
import { renderTerrain } from '../ui/terrainRenderer';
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
import { DialogBox } from '../ui/dialogBox';
import { Cutscene } from '../game/cutscene';
import { CUTSCENES } from '../game/cutscenes';
import { ObjectRenderer } from '../ui/objectRenderer';
import { drawPhysicsDebug } from '../ui/physicsDebugDraw';
import { pixelText } from '../ui/text';
import { SceneKey } from './keys';

const MODE_NAMES = ['PISO', 'PARED DER', 'TECHO', 'PARED IZQ'] as const;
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

/** Cuánto se ven el nombre del nivel y la ayuda de teclas (frames). */
const TITLE_FRAMES = 180;
const HELP_FRAMES = 600;

/** Fundido a negro al pasar de acto (ms). */
const LEAVE_FADE_MS = 600;

/** Sonidos de la llegada a Santi. */
const ARRIVAL_SFX: Readonly<Partial<Record<ArrivalEvent, SfxName>>> = {
  serve: 'monitor',
  crunch: 'crunch',
  tallyTick: 'croqueta',
  tallyDone: 'lifeUp',
};

/** Sonidos del jefe. */
const BOSS_SFX: Readonly<Partial<Record<Extract<GameEvent, { type: 'boss' }>['what'], SfxName>>> = {
  arrived: 'spring',
  fire: 'spring',
  stuck: 'crunch',
  hit: 'shieldLost',
  blast: 'pop',
  defeated: 'lifeUp',
  escaped: 'monitor',
};

/** Qué sonido provisorio suena para cada evento. */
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
  goal: 'lifeUp',
};

/** Datos con los que arranca la escena. */
export interface GameSceneData {
  level?: string;
  /** Puntaje y vidas que vienen del acto anterior. */
  carry?: { score: number; lives: number };
}

/** Un nivel jugable: un acto de Tiled o el sandbox de pruebas. */
export class GameScene extends Phaser.Scene {
  private levelId = FIRST_LEVEL;
  private carry: GameSceneData['carry'] = undefined;
  private santi: SantiView | null = null;
  private tally!: TallyPanel;
  private bossView!: BossRenderer;
  private dialog!: DialogBox;
  /** Escena del final de una zona (después de la tabla de puntaje). */
  private zoneOutro: Cutscene | null = null;
  private leaving = false;
  private loop!: FixedStepLoop;
  private session!: PlaySession;
  private paused = false;
  private sfx!: Sfx;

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
  private water: WaterRenderer | null = null;
  private pauseText!: Phaser.GameObjects.BitmapText;
  private flyText!: Phaser.GameObjects.BitmapText;
  private gameOverText!: Phaser.GameObjects.BitmapText;
  private levelTitle!: Phaser.GameObjects.BitmapText;
  private helpText!: Phaser.GameObjects.BitmapText;

  constructor() {
    super(SceneKey.Game);
  }

  init(data: GameSceneData): void {
    this.levelId = levelEntry(data.level ?? FIRST_LEVEL).id;
    this.carry = data.carry;
    this.santi = null;
    this.leaving = false;
    this.zoneOutro = null;
    this.paused = false;
    this.backdrop = null;
    this.parallax = null;
    this.water = null;
    this.stars = [];
  }

  create(): void {
    const level = this.loadLevel();
    this.session = new PlaySession(level);
    if (this.carry) {
      this.session.stats.score = this.carry.score;
      this.session.stats.lives = this.carry.lives;
    }
    this.sfx = new Sfx(this.sound instanceof Phaser.Sound.WebAudioSoundManager ? this.sound.context : null);

    useWorldCamera(this).setBackgroundColor(BACKGROUND_COLOR);
    if (level.art) {
      const art = zoneArt(level.art.zone);
      this.parallax = new ParallaxBackground(this, level.start.y - GAME_HEIGHT * 0.6);
      renderTerrain(this, level.map, `terrain-${this.levelId}`, art.ground).setDepth(-2);
      renderDeco(this, level.art, art.tileset());
      if (level.water.length > 0) this.water = new WaterRenderer(this, level.water);
    } else {
      this.backdrop = this.createBackdrop();
      renderCollisionMap(this, level.map, 'sandbox-tiles');
    }

    if (level.goal) this.santi = new SantiView(this, level.goal.x, level.goal.y);
    this.objectsView = new ObjectRenderer(this);
    this.enemiesView = new EnemyRenderer(this);
    this.bossView = new BossRenderer(this);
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

    this.hud = new Hud(this);
    this.tally = new TallyPanel(this, level.name);
    this.dialog = new DialogBox(this);
    this.levelTitle = pixelText(this, GAME_WIDTH / 2, 40, level.name, 0xffd39a).setOrigin(0.5).setScrollFactor(0).setDepth(20);
    this.helpText = pixelText(this, 4, GAME_HEIGHT - 22, '1 2 actos  0 sandbox  F1 debug  F2 vuelo  F4 jefe  R reiniciar', 0x8899bb)
      .setScrollFactor(0)
      .setDepth(20);
    this.pauseText = pixelText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, '¡Pausa!').setOrigin(0.5).setScrollFactor(0).setDepth(20);
    this.gameOverText = pixelText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, '¡Fin del juego!', 0xff8a7a)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(20);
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
    const outro = levelEntry(this.levelId).outro;
    if (outro) this.zoneOutro = new Cutscene(CUTSCENES[outro]);
    else this.leaveLevel();
  }

  /** Terminó la tabla: al acto siguiente con el puntaje y las vidas (o de vuelta al primero). */
  private leaveLevel(): void {
    if (this.leaving) return;
    this.leaving = true;
    const { score, lives } = this.session.stats;
    const data: GameSceneData = { level: nextLevel(this.levelId) ?? FIRST_LEVEL, carry: { score, lives } };
    this.cameras.main.fadeOut(LEAVE_FADE_MS, 0, 0, 0);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => this.scene.restart(data));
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
    const p1 = input.player(0);
    if (debug.resetRequested) {
      debug.resetRequested = false;
      this.session.restart();
    }
    if (debug.bossRequested) {
      debug.bossRequested = false;
      this.session.warpToBoss();
    }
    if (p1.pressed('pause')) this.paused = !this.paused;
    if (this.paused) return;

    if (this.zoneOutro) {
      if (this.zoneOutro.step(p1.pressed('jump')).includes('done')) this.leaveLevel();
    }

    const s = this.session;
    const events = s.step({ p1: toPhysicsInput(p1), p2: toPhysicsInput(input.player(1)), fly: debug.fly });
    for (const e of events) {
      const name = EVENT_SFX[e.type];
      if (name) this.sfx.play(name);
      if (e.type === 'croqueta') this.objectsView.sparkle(e.x, e.y);
      if (e.type === 'arrival') {
        const name = ARRIVAL_SFX[e.what];
        if (name) this.sfx.play(name);
        if (e.what === 'finished') this.finishLevel();
      }
      if (e.type === 'boss') {
        const name = BOSS_SFX[e.what];
        if (name) this.sfx.play(name);
      }
    }

    this.arenita.step(s.body, s.eating ? 'eat' : this.celebrating(s.body) ? 'celebrate' : null);
    // Alaska se sienta moviendo la cola mientras Arenita come, y después festeja.
    const alaskaSits = s.arrival?.phase === 'eat' && s.companion.body.grounded && Math.abs(s.companion.body.gsp) < 0.1;
    this.alaska.step(s.companion.body, companionOverride(s.companion) ?? (alaskaSits ? 'eat' : this.celebrating(s.companion.body) ? 'celebrate' : null));
  }

  private renderState(): void {
    const { debug } = services();
    const s = this.session;
    const p = s.body;
    const camX = Math.round(s.cam.x);
    const camY = Math.round(s.cam.y);
    this.cameras.main.setScroll(camX, camY);
    this.backdrop?.setTilePosition(Math.floor(camX * 0.25), Math.floor(camY * 0.25));
    this.parallax?.update(camX, camY);
    this.water?.render(s.objects, s.ticks, { x: camX, y: camY, width: GAME_WIDTH, height: GAME_HEIGHT });
    // El nombre del nivel se ve unos segundos al arrancar.
    this.levelTitle.setVisible(s.ticks < TITLE_FRAMES);
    this.helpText.setVisible((s.ticks < HELP_FRAMES || debug.visible) && !s.cutscene && !this.zoneOutro);

    this.objectsView.render(s.objects, s.ticks);
    this.enemiesView.render(s.enemies, s.ticks);
    const blink = s.stats.invulnerable > 0 && Math.floor(s.ticks / FX.blinkFrames) % 2 === 0;
    this.arenita.image.setVisible(!blink && s.gameOverTimer === null);
    this.arenita.render(p.x, p.y, p.underwater);
    this.renderEffects();
    this.renderCompanion();
    this.hud.render(s.stats, s.ticks, s.elapsed, TALLY.timeWarnFrames);
    this.santi?.render(s.arrival, p.x, s.ticks);
    this.tally.render(this.zoneOutro ? null : s.arrival, s.stats.score, s.ticks);
    this.bossView.render(s.bossFight?.boss ?? null, s.ticks);
    this.dialog.render(this.zoneOutro ?? s.cutscene, s.ticks);

    this.pauseText.setVisible(this.paused);
    this.gameOverText.setVisible(s.gameOverTimer !== null);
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
    this.alaska.render(a.x, a.y, a.underwater);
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
