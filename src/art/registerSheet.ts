import type Phaser from 'phaser';
import { overrideTextureKey } from './overrides';
import { packSheet, validateSheet, type SheetSpec } from './spritesheet';

/**
 * Registra la hoja en Phaser como textura `spec.key` con un cuadro con nombre por pose.
 * Si se cargó un PNG de reemplazo con las mismas dimensiones, se usa ese en lugar del generado.
 */
export function registerSheet(scene: Phaser.Scene, spec: SheetSpec): void {
  const { textures } = scene;
  if (textures.exists(spec.key)) return;
  const errors = validateSheet(spec);
  if (errors.length) throw new Error(`Hoja ${spec.key}: ${errors.join(', ')}`);

  const packed = packSheet(spec);
  const overrideKey = overrideTextureKey(spec.key);
  let texture: Phaser.Textures.Texture | null = null;

  if (textures.exists(overrideKey)) {
    const img = textures.get(overrideKey).getSourceImage();
    if (img.width === packed.width && img.height === packed.height) {
      texture = textures.addImage(spec.key, img as HTMLImageElement);
    } else {
      console.warn(
        `Sprite ${spec.key}: el PNG mide ${img.width}×${img.height} y se esperaba ${packed.width}×${packed.height}; uso el generado.`,
      );
    }
  }

  if (!texture) {
    const canvas = textures.createCanvas(spec.key, packed.width, packed.height);
    if (!canvas) throw new Error(`No se pudo crear la textura ${spec.key}`);
    const ctx = canvas.getContext();
    ctx.putImageData(new ImageData(new Uint8ClampedArray(packed.rgba), packed.width, packed.height), 0, 0);
    canvas.refresh();
    texture = canvas;
  }

  for (const f of packed.frames) texture.add(f.name, 0, f.x, f.y, f.w, f.h);
}
