import Phaser from 'phaser';
import { arenitaSheet } from '../art/sprites/arenita';
import { PlayerAnimator, type AnimView } from '../entities/player/animator';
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
import { pixelText } from '../ui/text';
import { SceneKey } from './keys';

const MODE_NAMES = ['PISO', 'PARED DER', 'TECHO', 'PARED IZQ'] as const;

/** Nivel de pruebas: motor de física con Arenita. */
export class SandboxScene extends Phaser.Scene {
  private loop!: FixedStepLoop;
  private level!: Level;
  private world!: PhysicsWorld;
  private body!: PlayerBody;
  private cam!: ClassicCamera;
  private paused = false;

  private animator!: PlayerAnimator;
  private view!: AnimView;
  private sprite!: Phaser.GameObjects.Image;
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

    const sheet = arenitaSheet();
    this.animator = new PlayerAnimator(sheet.animations);
    this.view = this.animator.step(this.body);
    this.sprite = this.add
      .image(0, 0, sheet.key, this.view.frame)
      .setOrigin(sheet.originX / sheet.frameWidth, sheet.originY / sheet.frameHeight);
    this.debugGfx = this.add.graphics().setDepth(10);

    pixelText(this, 4, 4, 'Fase 3 · Arenita', 0xffd39a).setScrollFactor(0);
    pixelText(this, 4, 14, 'F1 debug  F2 vuelo  F3 sprites  R reiniciar', 0x8899bb).setScrollFactor(0);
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
    if (debug.fly) {
      flyStep(this.body, physicsInput);
    } else {
      const ev = stepPlayer(this.body, physicsInput, this.world);
      if (ev.spindashReleased) this.cam.lag();
    }

    if (this.body.y > this.level.deathY) this.respawn();
    this.cam.update(this.body);
    this.view = this.animator.step(this.body);
  }

  private respawn(): void {
    this.body.reset(this.level.start.x, this.level.start.y);
    stepPlayer(this.body, NO_INPUT, this.world);
    this.cam.snapTo(this.body);
  }

  private renderState(): void {
    const { debug } = services();
    const p = this.body;
    const camX = Math.round(this.cam.x);
    const camY = Math.round(this.cam.y);
    this.cameras.main.setScroll(camX, camY);
    this.backdrop.setTilePosition(Math.floor(camX * 0.25), Math.floor(camY * 0.25));

    const v = this.view;
    // Al espejar, el píxel de origen cae un lugar a la izquierda: se compensa con +1.
    this.sprite
      .setFrame(v.frame)
      .setFlipX(v.flipX)
      .setPosition(Math.floor(p.x) + (v.flipX ? 1 : 0), Math.floor(p.y))
      .setRotation((-v.rotation * Math.PI) / 180);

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
      p.spindashing ? `CARGA ${p.spinrev.toFixed(2)}` : `TICK ${this.loop.ticks}`,
    ];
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
