import type Phaser from 'phaser';
import { cloudsBand, glareImage, islandsBand, riverBand, skyImage, treesBand, type BackdropImage } from '../art/tiles/backdrop';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

/** Una capa del fondo: textura repetida en x que se mueve a una fracción de la cámara. */
interface BandSpec {
  key: string;
  /** Fracción del movimiento horizontal de la cámara (0 = fija en pantalla). */
  factor: number;
  /** Y en pantalla con la cámara en `refY`. */
  screenY: number;
  /** Fracción vertical (si no, la de la capa). */
  verticalFactor?: number;
  make: () => BackdropImage;
}

/** Fracción del movimiento vertical de la cámara (relativa al horizontal de cada capa). */
const VERTICAL = 0.15;
/** El sol, fijo en pantalla. */
const SUN = { x: Math.round(GAME_WIDTH * 0.7), y: 92 } as const;
const RIVER_Y = 128;
const TREES_CROWN = 70;

/**
 * Fondo con parallax de la Costanera al atardecer (ver `src/art/tiles/backdrop.ts`): cielo con
 * el sol, nubes, islas del otro lado del río, el río con el brillo del sol y la arboleda.
 */
export class ParallaxBackground {
  private readonly sky: Phaser.GameObjects.Image;
  private readonly bands: { sprite: Phaser.GameObjects.TileSprite; spec: BandSpec }[] = [];

  constructor(
    scene: Phaser.Scene,
    /** Y de la cámara para la que se diseñó el fondo (más o menos el piso del acto). */
    private readonly refY: number,
  ) {
    this.sky = scene.add
      .image(0, 0, makeTexture(scene, 'bg-sky', () => skyImage(GAME_WIDTH, GAME_HEIGHT, SUN.x, SUN.y)))
      .setOrigin(0)
      .setScrollFactor(0)
      .setDepth(-20);
    const specs: BandSpec[] = [
      { key: 'bg-clouds', factor: 0.05, screenY: 14, make: () => cloudsBand(480, 76) },
      { key: 'bg-river', factor: 0.18, screenY: RIVER_Y, make: () => riverBand(256, 140) },
      { key: 'bg-glare', factor: 0, screenY: RIVER_Y + 2, verticalFactor: 0.18, make: () => glareImage(64, 60) },
      { key: 'bg-islands', factor: 0.12, screenY: RIVER_Y - 26, make: () => islandsBand(512, 28) },
      { key: 'bg-trees', factor: 0.4, screenY: 150, make: () => treesBand(384, 200, TREES_CROWN) },
    ];
    specs.forEach((spec, i) => {
      const key = makeTexture(scene, spec.key, spec.make);
      const tex = scene.textures.get(key).getSourceImage();
      const fixed = spec.factor === 0;
      const sprite = scene.add
        .tileSprite(fixed ? SUN.x - tex.width / 2 : 0, spec.screenY, fixed ? tex.width : GAME_WIDTH, tex.height, key)
        .setOrigin(0)
        .setScrollFactor(0)
        .setDepth(-19 + i);
      this.bands.push({ sprite, spec });
    });
  }

  update(camX: number, camY: number): void {
    for (const { sprite, spec } of this.bands) {
      sprite.setTilePosition(Math.floor(camX * spec.factor), 0);
      const v = (spec.verticalFactor ?? spec.factor) * VERTICAL;
      sprite.setY(Math.round(spec.screenY - (camY - this.refY) * v));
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
