import Phaser from 'phaser';
import { FONT_CELL_H, FONT_CELL_W, FONT_CHARS, FONT_GLYPHS } from './font';

export const FONT_KEY = 'pixel-font';
const CHARS_PER_ROW = 16;

/** Dibuja la fuente en una textura y la registra como fuente bitmap de Phaser. Idempotente. */
export function registerPixelFont(scene: Phaser.Scene): void {
  if (scene.cache.bitmapFont.exists(FONT_KEY)) return;

  const chars = [...FONT_CHARS];
  const rows = Math.ceil(chars.length / CHARS_PER_ROW);
  const texture = scene.textures.createCanvas(`${FONT_KEY}-img`, CHARS_PER_ROW * FONT_CELL_W, rows * FONT_CELL_H);
  if (!texture) throw new Error('No se pudo crear la textura de la fuente');
  const ctx = texture.getContext();
  ctx.fillStyle = '#ffffff';

  chars.forEach((ch, i) => {
    const glyph = FONT_GLYPHS[ch];
    if (!glyph) return;
    const ox = (i % CHARS_PER_ROW) * FONT_CELL_W;
    const oy = Math.floor(i / CHARS_PER_ROW) * FONT_CELL_H;
    glyph.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) {
        if (row[x] === '#') ctx.fillRect(ox + x, oy + y, 1, 1);
      }
    });
  });
  texture.refresh();

  const data = Phaser.GameObjects.RetroFont.Parse(scene, {
    image: `${FONT_KEY}-img`,
    width: FONT_CELL_W,
    height: FONT_CELL_H,
    chars: FONT_CHARS,
    charsPerRow: CHARS_PER_ROW,
    'spacing.x': 0,
    'spacing.y': 0,
    'offset.x': 0,
    'offset.y': 0,
    lineSpacing: 2,
  });
  scene.cache.bitmapFont.add(FONT_KEY, data);
}
