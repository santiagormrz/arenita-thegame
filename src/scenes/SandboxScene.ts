import Phaser from 'phaser';
import { BACKGROUND_COLOR, GAME_HEIGHT, GAME_WIDTH, MAX_STEPS_PER_FRAME, SIM_HZ, TILE_SIZE } from '../config';
import { FixedStepLoop } from '../core/FixedStepLoop';
import { ACTIONS, type Action, type ActionState } from '../core/input/actions';
import { services } from '../core/services';
import { pixelText, setPixelText } from '../ui/text';
import { SceneKey } from './keys';

/**
 * Movimiento provisorio de la Fase 1, solo para probar loop + input.
 * Se reemplaza por el motor de física propio en la Fase 2.
 */
const PLACEHOLDER = {
  accel: 0.25,
  friction: 0.2,
  maxSpeed: 4,
  gravity: 0.25,
  jump: 5.5,
  shortJump: 3,
  width: 16,
  height: 24,
} as const;

const FLOOR_Y = GAME_HEIGHT - TILE_SIZE * 2;

const ACTION_LABELS: Record<Action, string> = {
  left: '←',
  right: '→',
  up: '↑',
  down: '↓',
  jump: 'SALTO',
  pause: 'PAUSA',
};

class PlaceholderBody {
  vx = 0;
  vy = 0;
  grounded = true;
  flash = 0;

  constructor(
    public x: number,
    public y: number,
  ) {}

  step(input: ActionState): void {
    const dir = input.axisX;
    if (dir !== 0) {
      this.vx = Phaser.Math.Clamp(this.vx + dir * PLACEHOLDER.accel, -PLACEHOLDER.maxSpeed, PLACEHOLDER.maxSpeed);
    } else {
      this.vx -= Math.min(Math.abs(this.vx), PLACEHOLDER.friction) * Math.sign(this.vx);
    }

    if (this.grounded && input.pressed('jump')) {
      this.vy = -PLACEHOLDER.jump;
      this.grounded = false;
      this.flash = 8;
    }
    if (!this.grounded && input.released('jump') && this.vy < -PLACEHOLDER.shortJump) {
      this.vy = -PLACEHOLDER.shortJump;
    }

    this.vy += PLACEHOLDER.gravity;
    this.x = Phaser.Math.Clamp(this.x + this.vx, PLACEHOLDER.width / 2, GAME_WIDTH - PLACEHOLDER.width / 2);
    this.y += this.vy;
    if (this.y >= FLOOR_Y) {
      this.y = FLOOR_Y;
      this.vy = 0;
      this.grounded = true;
    }
    if (this.flash > 0) this.flash--;
  }
}

/** Escena de prueba de la Fase 1: escalado, paso fijo e input de los dos jugadores. */
export class SandboxScene extends Phaser.Scene {
  private loop!: FixedStepLoop;
  private bodies: PlaceholderBody[] = [];
  private sprites: Phaser.GameObjects.Rectangle[] = [];
  private actionCells: { action: Action; player: 0 | 1; cell: Phaser.GameObjects.Rectangle }[] = [];
  private padText!: Phaser.GameObjects.BitmapText;
  private pauseText!: Phaser.GameObjects.BitmapText;
  private paused = false;

  constructor() {
    super(SceneKey.Sandbox);
  }

  create(): void {
    this.cameras.main.setBackgroundColor(BACKGROUND_COLOR);
    this.drawBackground();

    pixelText(this, 8, 8, 'Arenita: Vuelta a Casa', 0xffd39a);
    pixelText(this, 8, 18, 'Fase 1 · base del proyecto', 0x8899bb);
    pixelText(this, 8, 32, 'Flechas/WASD mover  Z/Espacio/J saltar\nEnter pausa  F pantalla completa  F1 debug', 0xcccccc);

    this.drawInputPanel(0, 8, 62, 'J1');
    this.drawInputPanel(1, 8, 76, 'J2');
    this.padText = pixelText(this, 8, 92, '', 0x8899bb);
    this.pauseText = pixelText(this, GAME_WIDTH / 2, 120, '¡Pausa!', 0xffffff).setOrigin(0.5).setVisible(false);

    this.bodies = [new PlaceholderBody(GAME_WIDTH / 2 - 24, FLOOR_Y), new PlaceholderBody(GAME_WIDTH / 2 + 24, FLOOR_Y)];
    const colors = [0xe8b98a, 0x22222a];
    this.sprites = this.bodies.map((_, i) =>
      this.add
        .rectangle(0, 0, PLACEHOLDER.width, PLACEHOLDER.height, colors[i])
        .setOrigin(0.5, 1)
        .setStrokeStyle(1, i === 0 ? 0x8a94a8 : 0x666677),
    );

    this.loop = new FixedStepLoop(SIM_HZ, MAX_STEPS_PER_FRAME, () => this.step());
  }

  override update(_time: number, delta: number): void {
    this.loop.advance(delta);
    this.renderState();
  }

  /** Un paso de simulación (1/60 s). */
  private step(): void {
    const { input } = services();
    input.poll();
    if (input.player(0).pressed('pause')) this.paused = !this.paused;
    if (this.paused) return;
    this.bodies.forEach((body, i) => body.step(input.player(i as 0 | 1)));
  }

  private renderState(): void {
    const { input, debug } = services();

    this.bodies.forEach((body, i) => {
      const sprite = this.sprites[i];
      if (!sprite) return;
      sprite.setPosition(Math.round(body.x), Math.round(body.y));
      sprite.setFillStyle(body.flash > 0 ? 0xffffff : i === 0 ? 0xe8b98a : 0x22222a);
    });

    for (const { action, player, cell } of this.actionCells) {
      const state = input.player(player);
      cell.setFillStyle(state.held(action) ? 0x4fb34f : 0x2a2a3a);
    }

    const pads = [0, 1].map((i) => input.gamepads.id(i));
    setPixelText(
      this.padText,
      pads.some(Boolean)
        ? pads.map((id, i) => `Gamepad ${i + 1}: ${id ? 'conectado' : '-'}`).join('   ')
        : 'Sin gamepad (apretá un botón del control para detectarlo)',
    );
    this.pauseText.setVisible(this.paused);

    const p1 = this.bodies[0];
    debug.lines = [
      `TICKS ${this.loop.ticks}`,
      `PASOS/FRAME ${this.loop.stepsLastFrame}`,
      p1 ? `J1 X ${p1.x.toFixed(1)} Y ${p1.y.toFixed(1)}` : '',
      p1 ? `J1 VX ${p1.vx.toFixed(2)} VY ${p1.vy.toFixed(2)}` : '',
    ];
  }

  private drawBackground(): void {
    const g = this.add.graphics();
    g.fillStyle(0x181830, 1);
    for (let y = 0; y < FLOOR_Y; y += TILE_SIZE) {
      for (let x = (y / TILE_SIZE) % 2 === 0 ? 0 : TILE_SIZE; x < GAME_WIDTH; x += TILE_SIZE * 2) {
        g.fillRect(x, y, TILE_SIZE, TILE_SIZE);
      }
    }
    for (let x = 0; x < GAME_WIDTH; x += TILE_SIZE) {
      g.fillStyle((x / TILE_SIZE) % 2 === 0 ? 0x6a6a7a : 0x5a5a6a, 1);
      g.fillRect(x, FLOOR_Y, TILE_SIZE, TILE_SIZE * 2);
    }
    g.fillStyle(0x9a9aaa, 1);
    g.fillRect(0, FLOOR_Y, GAME_WIDTH, 1);
  }

  private drawInputPanel(player: 0 | 1, x: number, y: number, label: string): void {
    pixelText(this, x, y + 1, label, 0xffffff);
    let cx = x + 18;
    for (const action of ACTIONS) {
      const text = ACTION_LABELS[action];
      const w = text.length * 6 + 4;
      const cell = this.add.rectangle(cx, y, w, 10, 0x2a2a3a).setOrigin(0, 0);
      pixelText(this, cx + 2, y + 1, text, 0xffffff);
      this.actionCells.push({ action, player, cell });
      cx += w + 2;
    }
  }
}
