import type Phaser from 'phaser';
import type { PlayerStats } from '../game/PlayerStats';
import { formatClock } from '../game/clock';
import { pixelText, setPixelText } from './text';

const COLORS = { label: 0xffd23f, value: 0xffffff, warn: 0xff5a4e } as const;
/** Con 0 croquetas el número titila en rojo cada tantos frames. */
const BLINK_FRAMES = 16;

/**
 * HUD mínimo del sandbox: croquetas, vidas y puntos (el definitivo, con tiempo y transiciones,
 * llega en la Fase 9).
 */
export class Hud {
  private readonly croquetas: Phaser.GameObjects.BitmapText;
  private readonly lives: Phaser.GameObjects.BitmapText;
  private readonly score: Phaser.GameObjects.BitmapText;
  private readonly effects: Phaser.GameObjects.BitmapText;
  private readonly time: Phaser.GameObjects.BitmapText;

  constructor(scene: Phaser.Scene) {
    const label = (y: number, text: string) => pixelText(scene, 4, y, text, COLORS.label).setScrollFactor(0).setDepth(20);
    label(4, 'PUNTOS');
    label(14, 'CROQUETAS');
    label(24, 'VIDAS');
    label(34, 'TIEMPO');
    const value = (y: number) => pixelText(scene, 64, y, '0', COLORS.value).setScrollFactor(0).setDepth(20);
    this.score = value(4);
    this.croquetas = value(14);
    this.lives = value(24);
    this.time = value(34);
    this.effects = pixelText(scene, 4, 44, '', 0x9cd8ff).setScrollFactor(0).setDepth(20);
  }

  /** `elapsed` = tiempo del acto en frames; `warnFrom` = desde cuándo titila (cerca del límite). */
  render(stats: PlayerStats, ticks: number, elapsed: number, warnFrom: number): void {
    setPixelText(this.time, formatClock(elapsed));
    this.time.setTint(elapsed >= warnFrom && Math.floor(ticks / BLINK_FRAMES) % 2 === 0 ? COLORS.warn : COLORS.value);
    setPixelText(this.score, String(stats.score));
    setPixelText(this.croquetas, String(stats.croquetas));
    this.croquetas.setTint(stats.croquetas === 0 && Math.floor(ticks / BLINK_FRAMES) % 2 === 0 ? COLORS.warn : COLORS.value);
    setPixelText(this.lives, String(stats.lives));
    const fx: string[] = [];
    if (stats.shield) fx.push('COLLAR');
    if (stats.shoes > 0) fx.push(`PANTUFLAS ${Math.ceil(stats.shoes / 60)}`);
    if (stats.invincible > 0) fx.push(`ESTRELLA ${Math.ceil(stats.invincible / 60)}`);
    setPixelText(this.effects, fx.join('  '));
  }
}
