import type Phaser from 'phaser';
import { COSTANERA_SKY as SKY } from '../art/tiles/costanera';
import { hash2, valueNoise } from '../art/pixel/shapes';
import { GAME_HEIGHT, GAME_WIDTH } from '../config';

/** Una capa del fondo: textura repetida en x que se mueve a una fracción de la cámara. */
interface BandSpec {
  key: string;
  width: number;
  height: number;
  /** Fracción del movimiento horizontal de la cámara. */
  factor: number;
  /** Y en pantalla con la cámara en `refY`. */
  screenY: number;
  draw: (img: ImageData) => void;
}

/** Fracción del movimiento vertical de la cámara (relativa al horizontal de cada capa). */
const VERTICAL = 0.15;

/**
 * Fondo con parallax de la Costanera al atardecer: cielo en degradé con el sol, nubes,
 * islas del otro lado del río, el río con el reflejo del sol y una línea de árboles cercana.
 */
export class ParallaxBackground {
  private readonly sky: Phaser.GameObjects.Image;
  private readonly bands: { sprite: Phaser.GameObjects.TileSprite; spec: BandSpec }[] = [];

  constructor(
    scene: Phaser.Scene,
    /** Y de la cámara para la que se diseñó el fondo (más o menos el piso del acto). */
    private readonly refY: number,
  ) {
    this.sky = scene.add.image(0, 0, makeTexture(scene, 'bg-sky', GAME_WIDTH, GAME_HEIGHT, drawSky)).setOrigin(0).setScrollFactor(0).setDepth(-20);
    const specs: BandSpec[] = [
      { key: 'bg-clouds', width: 320, height: 70, factor: 0.05, screenY: 18, draw: drawClouds },
      { key: 'bg-river', width: 256, height: 140, factor: 0.18, screenY: 128, draw: drawRiver },
      { key: 'bg-islands', width: 512, height: 26, factor: 0.12, screenY: 104, draw: drawIslands },
      { key: 'bg-trees', width: 384, height: 200, factor: 0.4, screenY: 150, draw: drawTrees },
    ];
    specs.forEach((spec, i) => {
      const key = makeTexture(scene, spec.key, spec.width, spec.height, spec.draw);
      const sprite = scene.add.tileSprite(0, spec.screenY, GAME_WIDTH, spec.height, key).setOrigin(0).setScrollFactor(0).setDepth(-19 + i);
      this.bands.push({ sprite, spec });
    });
  }

  update(camX: number, camY: number): void {
    for (const { sprite, spec } of this.bands) {
      sprite.setTilePosition(Math.floor(camX * spec.factor), 0);
      sprite.setY(Math.round(spec.screenY - (camY - this.refY) * spec.factor * VERTICAL));
    }
  }

  destroy(): void {
    this.sky.destroy();
    for (const b of this.bands) b.sprite.destroy();
  }
}

function makeTexture(scene: Phaser.Scene, key: string, w: number, h: number, draw: (img: ImageData) => void): string {
  if (scene.textures.exists(key)) return key;
  const canvas = scene.textures.createCanvas(key, w, h);
  if (!canvas) throw new Error(`No se pudo crear ${key}`);
  const ctx = canvas.getContext();
  const img = ctx.createImageData(w, h);
  draw(img);
  ctx.putImageData(img, 0, 0);
  canvas.refresh();
  return key;
}

function put(img: ImageData, x: number, y: number, rgb: number): void {
  if (x < 0 || y < 0 || x >= img.width || y >= img.height) return;
  const p = (y * img.width + x) * 4;
  img.data[p] = (rgb >> 16) & 255;
  img.data[p + 1] = (rgb >> 8) & 255;
  img.data[p + 2] = rgb & 255;
  img.data[p + 3] = 255;
}

/** Degradé en bandas con tramado (dithering) entre colores, como los fondos de 16 bits. */
function drawSky(img: ImageData): void {
  const g = SKY.gradient;
  const bands = g.length - 1;
  for (let y = 0; y < img.height; y++) {
    const t = (y / (img.height * 0.62)) * bands;
    const i = Math.min(bands - 1, Math.floor(t));
    const f = Math.min(1, t - i);
    for (let x = 0; x < img.width; x++) {
      const threshold = BAYER[(y % 4) * 4 + (x % 4)] ?? 0;
      put(img, x, y, (f > threshold ? g[i + 1] : g[i]) ?? 0);
    }
  }
  // Sol bajo, sobre el horizonte.
  const sx = Math.round(img.width * 0.7);
  const sy = 92;
  for (let y = sy - 24; y <= sy + 24; y++)
    for (let x = sx - 24; x <= sx + 24; x++) {
      const d = Math.hypot(x - sx, y - sy);
      if (d <= 14) put(img, x, y, SKY.sun);
      else if (d <= 18 && (x + y) % 2 === 0) put(img, x, y, SKY.sunGlow);
    }
}

const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => (v + 0.5) / 16);

function drawClouds(img: ImageData): void {
  for (let y = 0; y < img.height; y++)
    for (let x = 0; x < img.width; x++) {
      // Nubes alargadas: ruido estirado en x, que se repite en el ancho de la textura.
      const n = valueNoise((x % img.width) / 40, y / 9) * 0.7 + valueNoise(x / 13, y / 5) * 0.3;
      const fade = 1 - Math.abs(y - img.height / 2) / (img.height / 2);
      const v = n * fade;
      if (v > 0.5) put(img, x, y, v > 0.6 ? SKY.cloud : SKY.cloudShade);
    }
  seamless(img);
}

function drawIslands(img: ImageData): void {
  for (let x = 0; x < img.width; x++) {
    const h = 6 + Math.round(valueNoise(x / 60, 0) * 8 + valueNoise(x / 9, 3) * 4);
    // Algún árbol alto aislado.
    const tree = hash2(Math.floor(x / 23), 7) > 0.8 && x % 23 < 5 ? 6 : 0;
    for (let y = img.height - h - tree; y < img.height; y++) put(img, x, y, y < img.height - h + 1 ? SKY.islandsLight : SKY.islands);
  }
  seamless(img);
}

function drawRiver(img: ImageData): void {
  for (let y = 0; y < img.height; y++)
    for (let x = 0; x < img.width; x++) {
      // Destellos del sol en el agua: rayitas horizontales más densas arriba.
      const glint = hash2(Math.floor(x / 6), y) > 0.93 - (1 - y / img.height) * 0.05 && y % 3 === 0;
      put(img, x, y, glint ? SKY.riverLight : SKY.river);
    }
}

function drawTrees(img: ImageData): void {
  for (let x = 0; x < img.width; x++) {
    // Copas en los primeros 70 px; abajo, la barranca llena (por si la cámara baja mucho).
    const crown = 30 + Math.round(valueNoise(x / 18, 1) * 22 + valueNoise(x / 5, 2) * 6);
    for (let y = 70 - crown; y < img.height; y++) {
      const light = y < 70 - crown + 2 && hash2(x, y) > 0.4;
      put(img, x, y, light ? SKY.treesLight : SKY.trees);
    }
  }
  seamless(img);
}

/** Funde el borde derecho con el izquierdo para que la textura repetida no muestre la costura. */
function seamless(img: ImageData): void {
  const blend = 12;
  for (let y = 0; y < img.height; y++)
    for (let i = 0; i < blend; i++) {
      const x = img.width - blend + i;
      const src = (y * img.width + i) * 4;
      const dst = (y * img.width + x) * 4;
      if ((i / blend) > 0.5) for (let c = 0; c < 4; c++) img.data[dst + c] = img.data[src + c] ?? 0;
    }
}
