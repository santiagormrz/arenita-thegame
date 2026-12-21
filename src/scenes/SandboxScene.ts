import Phaser from 'phaser';
import { alaskaSheet } from '../art/sprites/alaska';
import { arenitaSheet } from '../art/sprites/arenita';
import { objectsSheet } from '../art/sprites/objects';
import { propsSheet } from '../art/sprites/props';
import { Sfx, type SfxName } from '../audio/sfx';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH, MAX_STEPS_PER_FRAME, SIM_HZ } from '../config';
import { FixedStepLoop } from '../core/FixedStepLoop';
import { toPhysicsInput } from '../core/input/physicsInput';
import { services } from '../core/services';
import type { Ball } from '../entities/companion/Ball';
import { companionOverride } from '../entities/companion/companionAnim';
import { PlaySession, type GameEvent } from '../game/PlaySession';
import { buildSandboxLevel } from '../levels/sandbox';
import { modeFromAngle } from '../physics/angles';
import { CharacterSprite } from '../ui/characterSprite';
import { Hud } from '../ui/hud';
import { renderCollisionMap } from '../ui/levelRenderer';
import { EnemyRenderer } from '../ui/enemyRenderer';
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
};

/** Nivel de pruebas: física, Alaska y objetos. */
export class SandboxScene extends Phaser.Scene {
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
  private backdrop!: Phaser.GameObjects.TileSprite;
  private pauseText!: Phaser.GameObjects.BitmapText;
  private flyText!: Phaser.GameObjects.BitmapText;
  private gameOverText!: Phaser.GameObjects.BitmapText;

  constructor() {
    super(SceneKey.Sandbox);
  }

  create(): void {
    const level = buildSandboxLevel();
    this.session = new PlaySession(level);
    this.sfx = new Sfx(this.sound instanceof Phaser.Sound.WebAudioSoundManager ? this.sound.context : null);

    this.cameras.main.setBackgroundColor(BACKGROUND_COLOR);
    this.backdrop = this.createBackdrop();
    renderCollisionMap(this, level.map, 'sandbox-tiles');

    this.objectsView = new ObjectRenderer(this);
    this.enemiesView = new EnemyRenderer(this);
    // Alaska va detrás de Arenita.
    this.alaska = new CharacterSprite(this, alaskaSheet(), this.session.companion.body);
    this.arenita = new CharacterSprite(this, arenitaSheet(), this.session.body);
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
    pixelText(this, 4, GAME_HEIGHT - 32, 'Fase 6 · Enemigos', 0xffd39a).setScrollFactor(0).setDepth(20);
    pixelText(this, 4, GAME_HEIGHT - 22, 'F1 debug  F2 vuelo  F3 sprites  R reiniciar', 0x8899bb).setScrollFactor(0).setDepth(20);
    this.pauseText = pixelText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, '¡Pausa!').setOrigin(0.5).setScrollFactor(0).setDepth(20);
    this.gameOverText = pixelText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, '¡Fin del juego!', 0xff8a7a)
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(20);
    this.flyText = pixelText(this, 4, GAME_HEIGHT - 12, 'Modo vuelo (salto = rápido)', 0x9cff9c).setScrollFactor(0).setDepth(20);

    this.loop = new FixedStepLoop(SIM_HZ, MAX_STEPS_PER_FRAME, () => this.step());
    this.renderState();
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
    if (p1.pressed('pause')) this.paused = !this.paused;
    if (this.paused) return;

    const s = this.session;
    const events = s.step({ p1: toPhysicsInput(p1), p2: toPhysicsInput(input.player(1)), fly: debug.fly });
    for (const e of events) {
      const name = EVENT_SFX[e.type];
      if (name) this.sfx.play(name);
      if (e.type === 'croqueta') this.objectsView.sparkle(e.x, e.y);
    }

    this.arenita.step(s.body, s.eating ? 'eat' : null);
    this.alaska.step(s.companion.body, companionOverride(s.companion));
  }

  private renderState(): void {
    const { debug } = services();
    const s = this.session;
    const p = s.body;
    const camX = Math.round(s.cam.x);
    const camY = Math.round(s.cam.y);
    this.cameras.main.setScroll(camX, camY);
    this.backdrop.setTilePosition(Math.floor(camX * 0.25), Math.floor(camY * 0.25));

    this.objectsView.render(s.objects, s.ticks);
    this.enemiesView.render(s.enemies, s.ticks);
    this.arenita.render(p.x, p.y);
    const blink = s.stats.invulnerable > 0 && Math.floor(s.ticks / FX.blinkFrames) % 2 === 0;
    this.arenita.image.setVisible(!blink && s.gameOverTimer === null);
    this.renderEffects();
    this.renderCompanion();
    this.hud.render(s.stats, s.ticks);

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
    this.alaska.render(a.x, a.y);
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
