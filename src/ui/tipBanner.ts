import type Phaser from 'phaser';
import { FONT_CELL_H } from '../art/font';
import { GAME_WIDTH } from '../config';
import { reduceFlashes } from './flashes';
import { pixelText, setPixelText } from './text';

/**
 * Cartel de consejos del tutorial: el juego está detenido mientras se ve. Arriba, a la derecha del HUD; entra
 * con un fundido corto y abajo avisa con qué se sigue.
 */
const BANNER = { top: 6, padX: 9, padY: 7, depth: 25, fadeFrames: 8, lineGap: 4, hintGap: 6 } as const;
const COLORS = { box: 0x1a1430, border: 0xffd39a, text: 0xfff6e8, hint: 0xffd39a } as const;
const BOX_ALPHA = 0.92;
const HINT_BLINK = 24;
/** Centrado en lo que queda a la derecha del HUD (puntos, tiempo y croquetas ocupan ~90 px). */
const HUD_RIGHT = 92;
const CENTER_X = Math.round((HUD_RIGHT + GAME_WIDTH) / 2);

export class TipBanner {
  private readonly border: Phaser.GameObjects.Rectangle;
  private readonly box: Phaser.GameObjects.Rectangle;
  private readonly text: Phaser.GameObjects.BitmapText;
  private readonly hint: Phaser.GameObjects.BitmapText;
  private shown = '';
  /** 0 (oculto) a 1 (del todo visible). */
  private alpha = 0;
  private height = 0;

  constructor(scene: Phaser.Scene) {
    const fixed = <T extends Phaser.GameObjects.Components.ScrollFactor & Phaser.GameObjects.Components.Depth>(o: T, d: number): T => {
      o.setScrollFactor(0).setDepth(BANNER.depth + d);
      return o;
    };
    const cx = CENTER_X;
    this.border = fixed(scene.add.rectangle(cx, 0, 10, 10, COLORS.border).setOrigin(0.5, 0), 0);
    this.box = fixed(scene.add.rectangle(cx, 0, 10, 10, COLORS.box).setOrigin(0.5, 0), 1);
    this.text = fixed(pixelText(scene, cx, 0, '', COLORS.text).setOrigin(0.5, 0).setCenterAlign(), 2);
    this.text.setLineSpacing(BANNER.lineGap);
    this.hint = fixed(pixelText(scene, cx, 0, '', COLORS.hint).setOrigin(0.5, 0), 2);
    this.apply(false, 0);
  }

  /** `text` = consejo en pantalla (null = ninguno); `hint` = cómo se sigue; `canClose` = ya se puede seguir. Una vez por cuadro. */
  render(text: string | null, hint: string, canClose: boolean, ticks: number): void {
    if (text !== null && text !== this.shown && this.alpha === 0) {
      setPixelText(this.hint, hint);
      this.show(text);
    }
    const target = text !== null && text === this.shown ? 1 : 0;
    const step = 1 / BANNER.fadeFrames;
    this.alpha = target > this.alpha ? Math.min(1, this.alpha + step) : Math.max(0, this.alpha - step);
    this.apply(canClose && target === 1, ticks);
  }

  private show(text: string): void {
    this.shown = text;
    setPixelText(this.text, text);
    const lines = text.split('\n').length;
    const w = Math.max(Math.ceil(this.text.width), this.hint.width) + BANNER.padX * 2;
    this.height = lines * FONT_CELL_H + (lines - 1) * BANNER.lineGap + BANNER.hintGap + FONT_CELL_H + BANNER.padY * 2;
    this.border.setSize(w + 2, this.height + 2);
    this.box.setSize(w, this.height);
  }

  private apply(hint: boolean, ticks: number): void {
    // Baja un poco mientras aparece.
    const top = BANNER.top + Math.round((1 - this.alpha) * -4);
    const visible = this.alpha > 0;
    this.border.setVisible(visible).setAlpha(this.alpha).setY(top - 1);
    this.box.setVisible(visible).setAlpha(this.alpha * BOX_ALPHA).setY(top);
    this.text.setVisible(visible).setAlpha(this.alpha).setY(top + BANNER.padY);
    const blinkOn = reduceFlashes() || Math.floor(ticks / HINT_BLINK) % 2 === 0;
    this.hint.setVisible(visible && hint && blinkOn).setY(top + this.height - BANNER.padY - FONT_CELL_H);
  }
}
