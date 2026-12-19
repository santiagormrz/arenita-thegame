import type Phaser from 'phaser';
import { normalizeText } from '../art/font';
import { FONT_KEY } from '../art/registerFont';

/** Crea un texto con la fuente pixel art. El texto se normaliza a los glifos disponibles. */
export function pixelText(
  scene: Phaser.Scene,
  x: number,
  y: number,
  text: string,
  tint = 0xffffff,
): Phaser.GameObjects.BitmapText {
  const t = scene.add.bitmapText(x, y, FONT_KEY, normalizeText(text));
  t.setTint(tint);
  return t;
}

export function setPixelText(obj: Phaser.GameObjects.BitmapText, text: string): void {
  obj.setText(normalizeText(text));
}
