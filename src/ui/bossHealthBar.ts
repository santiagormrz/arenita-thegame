import type Phaser from 'phaser';
import { GAME_WIDTH } from '../config';
import type { BossHealth } from '../game/bossHealth';
import { reduceFlashes } from './flashes';
import { pixelText, setPixelText } from './text';

/** Barra de vida del jefe: arriba al centro, el nombre y un casillero por golpe que le falta. */
const BAR = { top: 5, nameGap: 10, cell: 12, cellH: 5, gap: 2, depth: 20, flashFrames: 24, padX: 6, padY: 3 } as const;
/** Fondo para que el nombre se lea sobre cualquier zona (como el cartel de los consejos). */
const PANEL = { color: 0x1a1430, alpha: 0.75 } as const;
const COLORS = { name: 0xffd39a, full: 0xff5a4e, empty: 0x3a2a48, border: 0x1a0e24, flash: 0xffffff, shadow: 0x1a0e24 } as const;
/** El centro entre el HUD de la izquierda y el borde derecho (como el cartel de los consejos). */
const HUD_RIGHT = 92;
const CENTER_X = Math.round((HUD_RIGHT + GAME_WIDTH) / 2);

export class BossHealthBar {
  private readonly name: Phaser.GameObjects.BitmapText;
  private readonly gfx: Phaser.GameObjects.Graphics;
  private lastHp = -1;
  /** Frames que le quedan al casillero recién perdido para titilar. */
  private flash = 0;

  constructor(scene: Phaser.Scene) {
    this.name = pixelText(scene, CENTER_X, BAR.top, '', COLORS.name)
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(BAR.depth + 1)
      .setDropShadow(1, 1, COLORS.shadow, 1)
      .setVisible(false);
    this.gfx = scene.add.graphics().setScrollFactor(0).setDepth(BAR.depth);
  }

  render(health: BossHealth | null, ticks: number): void {
    this.gfx.clear();
    if (!health) {
      this.name.setVisible(false);
      this.lastHp = -1;
      return;
    }
    if (this.lastHp > health.hp) this.flash = BAR.flashFrames;
    this.lastHp = health.hp;
    if (this.flash > 0) this.flash--;
    setPixelText(this.name, health.name);
    this.name.setVisible(true);
    const width = health.max * BAR.cell + (health.max - 1) * BAR.gap;
    const x0 = Math.round(CENTER_X - width / 2);
    const y = BAR.top + BAR.nameGap;
    const panelW = Math.max(width, this.name.width) + BAR.padX * 2;
    this.gfx
      .fillStyle(PANEL.color, PANEL.alpha)
      .fillRect(Math.round(CENTER_X - panelW / 2), BAR.top - BAR.padY, panelW, y + BAR.cellH + BAR.padY * 2 - BAR.top);
    this.gfx.fillStyle(COLORS.border, 1).fillRect(x0 - 1, y - 1, width + 2, BAR.cellH + 2);
    const blink = this.flash > 0 && (reduceFlashes() || Math.floor(ticks / 4) % 2 === 0);
    for (let i = 0; i < health.max; i++) {
      const color = i < health.hp ? COLORS.full : i === health.hp && blink ? COLORS.flash : COLORS.empty;
      this.gfx.fillStyle(color, 1).fillRect(x0 + i * (BAR.cell + BAR.gap), y, BAR.cell, BAR.cellH);
    }
  }

  setVisible(visible: boolean): void {
    this.gfx.setVisible(visible);
    if (!visible) this.name.setVisible(false);
  }
}
