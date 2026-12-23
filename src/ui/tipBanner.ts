import type Phaser from 'phaser';
import { FONT_GLYPH_H } from '../art/font';
import { GAME_WIDTH } from '../config';
import { pixelText, setPixelText } from './text';

/** Cartel de consejos del tutorial: arriba al centro, entra y sale con un fundido corto. */
const BANNER = { top: 6, padX: 7, padY: 5, depth: 25, fadeFrames: 10, lineGap: 3 } as const;
const COLORS = { box: 0x1a1430, border: 0xffd39a, text: 0xfff6e8 } as const;
const BOX_ALPHA = 0.88;
/** Centrado en lo que queda a la derecha del HUD (puntos, tiempo y croquetas ocupan ~90 px). */
const HUD_RIGHT = 92;
const CENTER_X = Math.round((HUD_RIGHT + GAME_WIDTH) / 2);

export class TipBanner {
  private readonly border: Phaser.GameObjects.Rectangle;
  private readonly box: Phaser.GameObjects.Rectangle;
  private readonly text: Phaser.GameObjects.BitmapText;
  private shown = '';
  /** 0 (oculto) a 1 (del todo visible). */
  private alpha = 0;

  constructor(scene: Phaser.Scene) {
    const fixed = <T extends Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T, d: number): T => {
      o.setScrollFactor(0).setDepth(BANNER.depth + d);
      return o;
    };
    this.border = fixed(scene.add.rectangle(CENTER_X, 0, 10, 10, COLORS.border).setOrigin(0.5, 0), 0);
    this.box = fixed(scene.add.rectangle(CENTER_X, 0, 10, 10, COLORS.box).setOrigin(0.5, 0), 1);
    this.text = fixed(pixelText(scene, CENTER_X, 0, '', COLORS.text).setOrigin(0.5, 0).setCenterAlign(), 2);
    this.text.setLineSpacing(BANNER.lineGap);
    this.apply();
  }

  /** `text` = consejo a mostrar (null = ninguno). Se llama una vez por paso. */
  render(text: string | null): void {
    if (text !== null && text !== this.shown && this.alpha === 0) this.show(text);
    const target = text !== null && text === this.shown ? 1 : 0;
    const step = 1 / BANNER.fadeFrames;
    this.alpha = target > this.alpha ? Math.min(1, this.alpha + step) : Math.max(0, this.alpha - step);
    this.apply();
  }

  private show(text: string): void {
    this.shown = text;
    setPixelText(this.text, text);
    const lines = text.split('\n').length;
    const w = Math.ceil(this.text.width) + BANNER.padX * 2;
    const h = lines * FONT_GLYPH_H + (lines - 1) * BANNER.lineGap + BANNER.padY * 2;
    this.border.setSize(w + 2, h + 2).setPosition(CENTER_X, BANNER.top - 1);
    this.box.setSize(w, h).setPosition(CENTER_X, BANNER.top);
    this.text.setPosition(CENTER_X, BANNER.top + BANNER.padY);
  }

  private apply(): void {
    // Baja un poco mientras aparece.
    const dy = Math.round((1 - this.alpha) * -4);
    const visible = this.alpha > 0;
    this.border.setVisible(visible).setAlpha(this.alpha).setY(BANNER.top - 1 + dy);
    this.box.setVisible(visible).setAlpha(this.alpha * BOX_ALPHA).setY(BANNER.top + dy);
    this.text.setVisible(visible).setAlpha(this.alpha).setY(BANNER.top + BANNER.padY + dy);
  }
}
