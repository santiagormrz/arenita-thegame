import type Phaser from 'phaser';
import { objectsSheet } from '../art/sprites/objects';
import { GAME_HEIGHT } from '../config';
import { formatClock } from '../game/clock';
import type { PlayerStats } from '../game/PlayerStats';
import { reduceFlashes } from './flashes';
import { pixelText, setPixelText } from './text';

const COLORS = { label: 0xffd23f, value: 0xffffff, warn: 0xff5a4e, effects: 0x9cd8ff, shadow: 0x1a0e24 } as const;
/** Con 0 croquetas (o al final del tiempo) el número titila en rojo cada tantos frames. */
const BLINK_FRAMES = 16;
const DEPTH = 20;
/** Columna de los valores y posición de los íconos (px de pantalla). */
const LAYOUT = { x: 6, valueX: 58, top: 5, row: 11, iconX: 12, livesY: GAME_HEIGHT - 14 } as const;

/**
 * HUD del juego: puntos, tiempo y croquetas arriba a la izquierda; vidas abajo con la cara de
 * Arenita; efectos activos (collar, pantuflas, estrella) debajo de las croquetas.
 */
export class Hud {
  private readonly croquetas: Phaser.GameObjects.BitmapText;
  private readonly lives: Phaser.GameObjects.BitmapText;
  private readonly score: Phaser.GameObjects.BitmapText;
  private readonly effects: Phaser.GameObjects.BitmapText;
  private readonly time: Phaser.GameObjects.BitmapText;
  private readonly all: Phaser.GameObjects.GameObject[] = [];

  constructor(scene: Phaser.Scene) {
    const text = (x: number, y: number, t: string, color: number) => {
      const o = pixelText(scene, x, y, t, color).setScrollFactor(0).setDepth(DEPTH).setDropShadow(1, 1, COLORS.shadow, 1);
      this.all.push(o);
      return o;
    };
    const row = (i: number) => LAYOUT.top + i * LAYOUT.row;
    text(LAYOUT.x, row(0), 'PUNTOS', COLORS.label);
    text(LAYOUT.x, row(1), 'TIEMPO', COLORS.label);
    this.score = text(LAYOUT.valueX, row(0), '0', COLORS.value);
    this.time = text(LAYOUT.valueX, row(1), '0:00', COLORS.value);

    const objects = objectsSheet();
    const icon = (frame: string, y: number) => {
      const img = scene.add
        .image(LAYOUT.iconX, y, objects.key, frame)
        .setOrigin(0.5)
        .setScrollFactor(0)
        .setDepth(DEPTH);
      this.all.push(img);
    };
    icon('croqueta0', row(2) + 3);
    this.croquetas = text(LAYOUT.x + 16, row(2), '0', COLORS.value);
    this.effects = text(LAYOUT.x, row(3) + 2, '', COLORS.effects);
    icon('icon_life', LAYOUT.livesY + 3);
    this.lives = text(LAYOUT.x + 16, LAYOUT.livesY, 'x3', COLORS.value);
  }

  setVisible(visible: boolean): void {
    for (const o of this.all) (o as unknown as Phaser.GameObjects.Components.Visible).setVisible(visible);
  }

  /** `elapsed` = tiempo del acto en frames; `warnFrom` = desde cuándo se pone rojo (cerca del límite). */
  render(stats: PlayerStats, ticks: number, elapsed: number, warnFrom: number): void {
    const steady = reduceFlashes();
    const blink = steady || Math.floor(ticks / BLINK_FRAMES) % 2 === 0;
    setPixelText(this.time, formatClock(elapsed));
    this.time.setTint(elapsed >= warnFrom && blink ? COLORS.warn : COLORS.value);
    setPixelText(this.score, String(stats.score));
    setPixelText(this.croquetas, String(stats.croquetas));
    this.croquetas.setTint(stats.croquetas === 0 && blink ? COLORS.warn : COLORS.value);
    setPixelText(this.lives, `x${stats.lives}`);
    const fx: string[] = [];
    if (stats.shield) fx.push('COLLAR');
    if (stats.shoes > 0) fx.push(`PANTUFLAS ${Math.ceil(stats.shoes / 60)}`);
    if (stats.invincible > 0) fx.push(`ESTRELLA ${Math.ceil(stats.invincible / 60)}`);
    setPixelText(this.effects, fx.join('  '));
  }
}
