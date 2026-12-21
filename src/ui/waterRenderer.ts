import type Phaser from 'phaser';
import { COSTANERA_SKY as SKY } from '../art/tiles/costanera';
import type { ObjectWorld } from '../objects/ObjectWorld';
import type { WaterZone } from '../physics/player/water';

/** Profundidades: el agua tapa a los personajes; los camalotes van detrás de ellos. */
const DEPTH = { back: -3, camalote: 0, water: 6, bubbles: 7 } as const;
const WATER_ALPHA = 0.35;
/** Alto de cada franja del fondo del agua (px). */
const DEEP_BAND = 24;
/** Olitas de la superficie: largo (px) y período (frames). */
const WAVE = { length: 16, period: 40 } as const;

const CAMALOTE = {
  leaf: 0x4f9a48,
  leafLight: 0x7cc160,
  leafDark: 0x2f6a3a,
  flower: 0xb38be0,
  flowerLight: 0xe2c8ff,
} as const;

/**
 * Agua del río: un velo azul translúcido encima de todo lo sumergido con la superficie
 * ondulando, los camalotes (flotan, se hunden un poco al pisarlos) y las burbujas.
 */
export class WaterRenderer {
  private readonly back: Phaser.GameObjects.Graphics;
  private readonly veil: Phaser.GameObjects.Graphics;
  private readonly bubbles: Phaser.GameObjects.Graphics;
  private camalotes: Phaser.GameObjects.TileSprite[] = [];
  private world: ObjectWorld | null = null;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly zones: readonly WaterZone[],
  ) {
    this.back = scene.add.graphics().setDepth(DEPTH.back);
    this.veil = scene.add.graphics().setDepth(DEPTH.water);
    this.bubbles = scene.add.graphics().setDepth(DEPTH.bubbles);
    makeCamaloteTexture(scene);
  }

  render(world: ObjectWorld, ticks: number, view: { x: number; y: number; width: number; height: number }): void {
    if (world !== this.world) this.build(world);
    world.camalotes.forEach((c, i) => {
      const b = c.bounds;
      this.camalotes[i]?.setPosition(b.x0, b.y0 - 4);
    });

    const g = this.veil.clear();
    const back = this.back.clear();
    const x0 = view.x - 1;
    const x1 = view.x + view.width + 1;
    for (const z of this.zones) {
      const left = Math.max(z.x0, x0);
      const right = Math.min(z.x1, x1);
      if (left >= right || z.top > view.y + view.height || z.bottom < view.y) continue;
      const bottom = Math.min(z.bottom, view.y + view.height + 1);
      // Fondo opaco detrás del suelo (tapa el cielo), en franjas cada vez más oscuras.
      for (let y = z.top; y < bottom; y += DEEP_BAND) {
        const band = Math.min(SKY.waterDeep.length - 1, Math.floor((y - z.top) / DEEP_BAND));
        back.fillStyle(SKY.waterDeep[band] ?? SKY.water, 1).fillRect(left, y, right - left, Math.min(DEEP_BAND, bottom - y));
      }
      g.fillStyle(SKY.water, WATER_ALPHA).fillRect(left, z.top + 2, right - left, bottom - z.top - 2);
      // Superficie: línea clara con olitas que se corren.
      const shift = Math.floor((ticks / WAVE.period) * WAVE.length) % WAVE.length;
      for (let x = Math.floor(left); x < right; x++) {
        const phase = (x + shift) % WAVE.length;
        const up = phase < WAVE.length / 2 ? 0 : 1;
        g.fillStyle(SKY.waterSurface, 0.9).fillRect(x, z.top + up, 1, 1);
        g.fillStyle(SKY.waterSurface, 0.35).fillRect(x, z.top + 1 + up, 1, 1);
      }
    }

    const bg = this.bubbles.clear();
    for (const vent of world.vents) {
      for (const b of vent.bubbles) {
        if (b.x < x0 || b.x > x1) continue;
        const r = b.big ? 4 : 1.5;
        bg.lineStyle(1, SKY.waterSurface, 0.9).strokeCircle(Math.round(b.x), Math.round(b.y), r);
        if (b.big) bg.fillStyle(0xffffff, 0.9).fillRect(Math.round(b.x) - 2, Math.round(b.y) - 2, 1, 1);
      }
    }
  }

  private build(world: ObjectWorld): void {
    for (const c of this.camalotes) c.destroy();
    this.world = world;
    this.camalotes = world.camalotes.map((c) => this.scene.add.tileSprite(0, 0, c.width, 12, CAMALOTE_KEY).setOrigin(0).setDepth(DEPTH.camalote));
  }

  destroy(): void {
    this.back.destroy();
    this.veil.destroy();
    this.bubbles.destroy();
    for (const c of this.camalotes) c.destroy();
  }
}

const CAMALOTE_KEY = 'camalote';

/** Tira de 16×12 que se repite: hojas redondeadas y alguna flor lila. */
function makeCamaloteTexture(scene: Phaser.Scene): void {
  if (scene.textures.exists(CAMALOTE_KEY)) return;
  const tex = scene.textures.createCanvas(CAMALOTE_KEY, 16, 12);
  if (!tex) return;
  const ctx = tex.getContext();
  const px = (x: number, y: number, c: number) => {
    ctx.fillStyle = `#${c.toString(16).padStart(6, '0')}`;
    ctx.fillRect(x, y, 1, 1);
  };
  // Hojas: dos lomitos por tile.
  for (let x = 0; x < 16; x++) {
    const h = Math.round(3 + 2 * Math.abs(Math.sin(((x + 2) / 16) * Math.PI * 2)));
    for (let y = 9 - h; y < 11; y++) {
      const top = y === 9 - h;
      px(x, y, top ? CAMALOTE.leafLight : y >= 9 ? CAMALOTE.leafDark : CAMALOTE.leaf);
    }
  }
  // Raíces bajo el agua.
  for (const x of [3, 8, 12]) px(x, 11, CAMALOTE.leafDark);
  // Flor.
  px(5, 1, CAMALOTE.flowerLight);
  px(4, 2, CAMALOTE.flower);
  px(6, 2, CAMALOTE.flower);
  px(5, 2, CAMALOTE.flowerLight);
  px(5, 3, CAMALOTE.leafDark);
  tex.refresh();
}
