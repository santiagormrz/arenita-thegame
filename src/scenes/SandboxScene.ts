import Phaser from 'phaser';
import { alaskaSheet } from '../art/sprites/alaska';
import { arenitaSheet } from '../art/sprites/arenita';
import { propsSheet } from '../art/sprites/props';
import { BallTriggers } from '../entities/companion/ballEvent';
import type { Ball } from '../entities/companion/Ball';
import { Companion, type CompanionContext } from '../entities/companion/Companion';
import { companionOverride } from '../entities/companion/companionAnim';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH, MAX_STEPS_PER_FRAME, SIM_HZ } from '../config';
import { ClassicCamera } from '../core/camera/ClassicCamera';
import { FixedStepLoop } from '../core/FixedStepLoop';
import { toPhysicsInput } from '../core/input/physicsInput';
import { services } from '../core/services';
import type { Level } from '../levels/Level';
import { buildSandboxLevel } from '../levels/sandbox';
import { modeFromAngle } from '../physics/angles';
import { NO_INPUT, PlayerBody } from '../physics/player/PlayerBody';
import { flyStep, stepPlayer, type PhysicsWorld } from '../physics/player/playerPhysics';
import { renderCollisionMap } from '../ui/levelRenderer';
import { drawPhysicsDebug } from '../ui/physicsDebugDraw';
import { CharacterSprite } from '../ui/characterSprite';
import { pixelText } from '../ui/text';
import { SceneKey } from './keys';

/** Alaska arranca un poco detrás de Arenita. */
const COMPANION_START_OFFSET = 26;
const MODE_NAMES = ['PISO', 'PARED DER', 'TECHO', 'PARED IZQ'] as const;
const COMPANION_MODE_NAMES = { follow: 'SIGUE', player: 'JUGADOR 2', respawn: 'BOLSA', ball: 'PELOTA' } as const;

/** Posiciones de los adornos de Alaska relativas a su cuerpo (px). */
const PROP_OFFSET = {
  bagY: -30,
  markY: -30,
  barkY: -32,
  /** La bolsa se balancea cada tantos frames. */
  bagSwayFrames: 24,
} as const;

/** Nivel de pruebas: motor de física con Arenita y Alaska. */
export class SandboxScene extends Phaser.Scene {
  private loop!: FixedStepLoop;
  private level!: Level;
  private world!: PhysicsWorld;
  private body!: PlayerBody;
  private cam!: ClassicCamera;
  private paused = false;

  private companion!: Companion;
  private ballTriggers!: BallTriggers;

  private arenita!: CharacterSprite;
  private alaska!: CharacterSprite;
  private ballSprite!: Phaser.GameObjects.Image;
  private bagSprite!: Phaser.GameObjects.Image;
  private markSprite!: Phaser.GameObjects.Image;
  private barkText!: Phaser.GameObjects.BitmapText;
  private debugGfx!: Phaser.GameObjects.Graphics;
  private backdrop!: Phaser.GameObjects.TileSprite;
  private pauseText!: Phaser.GameObjects.BitmapText;
  private flyText!: Phaser.GameObjects.BitmapText;

  constructor() {
    super(SceneKey.Sandbox);
  }

  create(): void {
    this.level = buildSandboxLevel();
    this.world = { map: this.level.map, switchers: this.level.switchers };
    this.body = new PlayerBody(this.level.start.x, this.level.start.y);
    this.cam = new ClassicCamera(GAME_WIDTH, GAME_HEIGHT, this.level.bounds);
    this.cam.snapTo(this.body);

    this.cameras.main.setBackgroundColor(BACKGROUND_COLOR);
    this.backdrop = this.createBackdrop();
    renderCollisionMap(this, this.level.map, 'sandbox-tiles');

    this.companion = new Companion(this.level.start.x - COMPANION_START_OFFSET, this.level.start.y);
    this.ballTriggers = this.makeBallTriggers();

    // Alaska va detrás de Arenita.
    this.alaska = new CharacterSprite(this, alaskaSheet(), this.companion.body);
    this.arenita = new CharacterSprite(this, arenitaSheet(), this.body);
    this.alaska.image.setDepth(1);
    this.arenita.image.setDepth(2);
    const props = propsSheet();
    const propOrigin = (img: Phaser.GameObjects.Image): Phaser.GameObjects.Image =>
      img.setOrigin(props.originX / props.frameWidth, props.originY / props.frameHeight).setVisible(false);
    this.ballSprite = propOrigin(this.add.image(0, 0, props.key, 'ball0').setDepth(3));
    this.bagSprite = propOrigin(this.add.image(0, 0, props.key, 'bag0').setDepth(1));
    this.markSprite = propOrigin(this.add.image(0, 0, props.key, 'mark').setDepth(3));
    this.barkText = pixelText(this, 0, 0, '¡Guau!', 0xfff2c0).setOrigin(0.5, 1).setDepth(3).setVisible(false);
    this.debugGfx = this.add.graphics().setDepth(10);

    pixelText(this, 4, 4, 'Fase 4 · Alaska', 0xffd39a).setScrollFactor(0);
    pixelText(this, 4, 14, 'F1 debug  F2 vuelo  F3 sprites  R reiniciar', 0x8899bb).setScrollFactor(0);
    pixelText(this, 4, 24, 'Jugador 2: teclado numerico (0 salta) o 2do mando', 0x8899bb).setScrollFactor(0);
    this.pauseText = pixelText(this, GAME_WIDTH / 2, GAME_HEIGHT / 2, '¡Pausa!').setOrigin(0.5).setScrollFactor(0);
    this.flyText = pixelText(this, 4, GAME_HEIGHT - 12, 'Modo vuelo (salto = rápido)', 0x9cff9c).setScrollFactor(0);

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
      this.respawn();
    }
    if (p1.pressed('pause')) this.paused = !this.paused;
    if (this.paused) return;

    const physicsInput = toPhysicsInput(p1);
    const prevX = this.body.x;
    if (debug.fly) {
      flyStep(this.body, physicsInput);
    } else {
      const ev = stepPlayer(this.body, physicsInput, this.world);
      if (ev.spindashReleased) this.cam.lag();
    }

    if (this.body.y > this.level.deathY) {
      this.respawn();
      return;
    }
    this.cam.update(this.body);

    const ctx = this.companionContext();
    this.companion.step(this.body, physicsInput, toPhysicsInput(input.player(1)), ctx, this.world);
    const startBall = this.ballTriggers.check(prevX, this.body.x, this.loop.ticks, {
      bossActive: ctx.bossActive,
      chaseActive: ctx.chaseActive,
      companionReady: this.companion.readyForBall,
    });
    if (startBall) this.companion.startBallEvent(ctx.view, this.body.facing);

    this.arenita.step(this.body);
    this.alaska.step(this.companion.body, companionOverride(this.companion));
  }

  private companionContext(): CompanionContext {
    return {
      view: { x: this.cam.x, y: this.cam.y, w: GAME_WIDTH, h: GAME_HEIGHT },
      deathY: this.level.deathY,
      bossActive: false,
      chaseActive: false,
    };
  }

  private makeBallTriggers(): BallTriggers {
    return new BallTriggers(this.level.ballTriggers.map((x) => ({ x, fired: false })));
  }

  private respawn(): void {
    this.body.reset(this.level.start.x, this.level.start.y);
    stepPlayer(this.body, NO_INPUT, this.world);
    this.cam.snapTo(this.body);
    this.companion.reset(this.level.start.x - COMPANION_START_OFFSET, this.level.start.y);
    stepPlayer(this.companion.body, NO_INPUT, this.world);
    this.ballTriggers = this.makeBallTriggers();
    this.arenita.step(this.body);
    this.alaska.step(this.companion.body);
  }

  private renderState(): void {
    const { debug } = services();
    const p = this.body;
    const camX = Math.round(this.cam.x);
    const camY = Math.round(this.cam.y);
    this.cameras.main.setScroll(camX, camY);
    this.backdrop.setTilePosition(Math.floor(camX * 0.25), Math.floor(camY * 0.25));

    const v = this.arenita.view;
    this.arenita.render(p.x, p.y);
    this.renderCompanion();

    this.pauseText.setVisible(this.paused);
    this.flyText.setVisible(debug.fly);
    this.debugGfx.setVisible(debug.visible);
    if (debug.visible) drawPhysicsDebug(this.debugGfx, p, this.level.switchers);

    const state = debug.fly
      ? 'VUELO'
      : p.spindashing
        ? 'SPIN DASH'
        : !p.grounded
          ? p.jumping
            ? 'SALTO'
            : 'AIRE'
          : p.rolling
            ? 'RODANDO'
            : p.skidding
              ? 'DERRAPE'
              : p.pushing
                ? 'EMPUJA'
                : p.balancing
                  ? 'BORDE'
                  : p.crouching
                    ? 'AGACHADA'
                    : p.lookingUp
                      ? 'MIRA ARRIBA'
                      : p.gsp === 0
                        ? 'QUIETA'
                        : 'CORRE';
    debug.lines = [
      `ESTADO ${state}`,
      `X ${p.x.toFixed(1)} Y ${p.y.toFixed(1)}`,
      `GSP ${p.gsp.toFixed(2)}`,
      `XSP ${p.xsp.toFixed(2)} YSP ${p.ysp.toFixed(2)}`,
      `ANG ${p.angle.toFixed(1)} ${p.grounded ? MODE_NAMES[modeFromAngle(p.angle)] : ''}`,
      `CAPA ${p.layer === 0 ? 'A' : 'B'}  LOCK ${p.controlLock}`,
      `ANIM ${v.animation} ${v.frame}`,
      `ALASKA ${COMPANION_MODE_NAMES[this.companion.mode]} ${this.alaska.view.animation}`,
      `  X ${this.companion.body.x.toFixed(0)} Y ${this.companion.body.y.toFixed(0)}`,
      p.spindashing ? `CARGA ${p.spinrev.toFixed(2)}` : `TICK ${this.loop.ticks}`,
    ];
  }

  private renderCompanion(): void {
    const c = this.companion;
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
      const sway = Math.floor(this.loop.ticks / PROP_OFFSET.bagSwayFrames) % 2;
      this.bagSprite.setFrame(`bag${sway}`).setPosition(ax, ay + PROP_OFFSET.bagY);
    }

    const surprised = c.ballEvent?.phase === 'surprise';
    this.markSprite.setVisible(surprised).setPosition(ax, ay + PROP_OFFSET.markY);

    this.barkText.setVisible(c.barkTimer > 0).setPosition(ax, ay + PROP_OFFSET.barkY);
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
