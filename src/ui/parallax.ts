import type Phaser from 'phaser';
import type { BackdropImage } from '../art/tiles/backdrop';
import { approachScale, backdropLayout, type BandLayout } from '../art/tiles/backdropLayouts';
import { GAME_WIDTH } from '../config';

/** Fracción del movimiento vertical de la cámara (relativa al horizontal de cada capa). */
const VERTICAL = 0.15;

/**
 * Fondo con parallax de una zona (ver `backdropLayouts.ts` y `src/art/tiles/backdrop.ts`): el
 * cielo fijo y bandas que se repiten en x, cada una a su velocidad.
 */
export class ParallaxBackground {
  private readonly sky: Phaser.GameObjects.Image;
  private readonly bands: { sprite: Phaser.GameObjects.TileSprite; spec: BandLayout }[] = [];

  constructor(
    scene: Phaser.Scene,
    /** Y de la cámara para la que se diseñó el fondo (más o menos el piso del acto). */
    private readonly refY: number,
    zone: string,
    /** Acto y ancho del nivel (para las capas que se acercan). */
    private readonly act = 1,
    private readonly levelWidth = 0,
  ) {
    const layout = backdropLayout(zone);
    this.sky = scene.add
      .image(0, 0, makeTexture(scene, layout.skyKey, layout.sky))
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(-20);
    layout.bands.forEach((spec, i) => {
      const key = makeTexture(scene, spec.key, spec.make);
      const tex = scene.textures.get(key).getSourceImage();
      const fixed = spec.factor === 0;
      const sprite = scene.add
        .tileSprite(fixed ? (spec.fixedX ?? GAME_WIDTH / 2) - tex.width / 2 : 0, spec.screenY, fixed ? tex.width : GAME_WIDTH, tex.height, key)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(-19 + i);
      // Las que se acercan crecen desde la base.
      if (spec.approach) sprite.setOrigin(0.5, 1).setX(spec.fixedX ?? GAME_WIDTH / 2);
      this.bands.push({ sprite, spec });
    });
  }

  update(camX: number, camY: number): void {
    for (const { sprite, spec } of this.bands) {
      const v = (spec.verticalFactor ?? spec.factor) * VERTICAL;
      sprite.setY(Math.round(spec.screenY - (camY - this.refY) * v));
      if (spec.approach) {
        const progress = this.levelWidth > GAME_WIDTH ? camX / (this.levelWidth - GAME_WIDTH) : 0;
        sprite.setScale(approachScale(spec.approach, this.act, progress));
        continue;
      }
      sprite.setTilePosition(Math.floor(camX * spec.factor), 0);
    }
  }

  destroy(): void {
    this.sky.destroy();
    for (const b of this.bands) b.sprite.destroy();
  }
}

function makeTexture(scene: Phaser.Scene, key: string, make: () => BackdropImage): string {
  if (scene.textures.exists(key)) return key;
  const src = make();
  const canvas = scene.textures.createCanvas(key, src.width, src.height);
  if (!canvas) throw new Error(`No se pudo crear ${key}`);
  const ctx = canvas.getContext();
  const img = ctx.createImageData(src.width, src.height);
  for (let i = 0; i < src.pixels.length; i++) {
    const c = src.pixels[i] ?? -1;
    if (c < 0) continue;
    img.data[i * 4] = (c >> 16) & 255;
    img.data[i * 4 + 1] = (c >> 8) & 255;
    img.data[i * 4 + 2] = c & 255;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  canvas.refresh();
  return key;
}
