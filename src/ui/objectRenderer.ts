import type Phaser from 'phaser';
import { reduceFlashes, STEADY_ALPHA } from './flashes';
import { objectsSheet } from '../art/sprites/objects';
import { OBJ } from '../objects/objectConstants';
import type { ObjectWorld } from '../objects/ObjectWorld';

/** Profundidades: objetos detrás de los personajes, croquetas y efectos delante. */
const DEPTH = { back: 0.5, front: 3, effects: 4 } as const;
/** Mitad del cuadro: los objetos ubicados por el centro se dibujan bajando esto. */
const HALF = 16;
/** Tramo de pinches y plataformas (px). */
const CHUNK = 16;
/** Croquetas cayendo al tazón durante el llenado. */
const FALLING_KIBBLES = 3;

/** Destello al juntar una croqueta. */
interface Sparkle {
  image: Phaser.GameObjects.Image;
  age: number;
}

/**
 * Dibuja los objetos de un `ObjectWorld`. Se reconstruye solo cuando el mundo cambia
 * (reaparecer vuelve a crear croquetas y monitores).
 */
export class ObjectRenderer {
  private world: ObjectWorld | null = null;
  private builtFrom: readonly unknown[] | null = null;
  private images: Phaser.GameObjects.GameObject[] = [];
  private croquetas: Phaser.GameObjects.Image[] = [];
  private monitors: Phaser.GameObjects.Image[] = [];
  private icons: Phaser.GameObjects.Image[] = [];
  private springs: Phaser.GameObjects.Image[] = [];
  private boosters: Phaser.GameObjects.Image[] = [];
  private platforms: Phaser.GameObjects.Image[][] = [];
  private bridges: Phaser.GameObjects.Image[][] = [];
  private bowls: Phaser.GameObjects.Image[] = [];
  private cars: [Phaser.GameObjects.Image, Phaser.GameObjects.Image][] = [];
  /** Lo que se redibuja cada cuadro: luces de los autos que vienen y filtraciones. */
  private fx: Phaser.GameObjects.Graphics | null = null;
  private falling: Phaser.GameObjects.Image[][] = [];
  private loose: Phaser.GameObjects.Image[] = [];
  private sparkles: Sparkle[] = [];
  private readonly key = objectsSheet().key;

  constructor(private readonly scene: Phaser.Scene) {}

  /** Destello en (x, y) (al juntar una croqueta). */
  sparkle(x: number, y: number): void {
    const image = this.add(x, y + HALF, 'sparkle0', DEPTH.effects);
    this.sparkles.push({ image, age: 0 });
  }

  render(world: ObjectWorld, ticks: number): void {
    if (world !== this.world || world.croquetas !== this.builtFrom) this.build(world);
    const spin = Math.floor(ticks / 8) % 4;
    const croquetaFrame = `croqueta${[0, 1, 2, 1][spin] ?? 0}`;

    world.croquetas.forEach((c, i) => this.croquetas[i]?.setVisible(!c.collected).setFrame(croquetaFrame));

    world.monitors.forEach((m, i) => {
      this.monitors[i]?.setFrame(m.broken ? 'monitorBroken' : `monitor_${m.kind}`);
      const icon = this.icons[i];
      if (!icon) return;
      const showing = m.broken && m.brokenFor < OBJ.monitor.iconRiseFrames + 30;
      const rise = Math.min(m.brokenFor, OBJ.monitor.iconRiseFrames);
      icon.setVisible(showing).setPosition(m.x, m.floorY - 14 + HALF - rise);
    });

    world.springs.forEach((s, i) => {
      const open = s.anim > 0 ? 1 : 0;
      const frame = s.dir === 'up' ? `spring_${s.power === OBJ.spring.red ? 'red' : 'yellow'}${open}` : `springSide${open}`;
      this.springs[i]?.setFrame(frame);
    });

    const boost = `booster${Math.floor(ticks / 6) % 3}`;
    for (const b of this.boosters) b.setFrame(boost);

    world.platforms.forEach((p, i) => {
      this.platforms[i]?.forEach((img, k) => img.setPosition(p.bounds.x0 + CHUNK / 2 + k * CHUNK, p.bounds.y1));
    });

    world.bridges.forEach((b, i) => {
      b.planks.forEach((p, k) => {
        const img = this.bridges[i]?.[k];
        if (!img) return;
        img.setVisible(p.state !== 'gone').setPosition(p.bounds.x0 + CHUNK / 2 + p.shake, p.bounds.y1);
        img.setAngle(p.state === 'falling' ? Math.min(30, p.fall) * (k % 2 ? 1 : -1) : 0);
      });
    });

    world.bowls.forEach((b, i) => {
      const level = b.active ? Math.min(4, Math.floor((b.fill / OBJ.bowl.fillFrames) * 4) + (b.filled ? 0 : 1)) : 0;
      this.bowls[i]?.setFrame(`bowl${b.filled ? 4 : level}`);
      this.falling[i]?.forEach((img, k) => {
        const t = b.fill - k * 10;
        const visible = b.active && !b.filled && t >= 0 && t < 24;
        img.setVisible(visible).setPosition(b.x - 4 + k * 4, b.y - 40 + t * 1.3 + HALF);
      });
    });

    world.cars.forEach((c, i) => {
      const pair = this.cars[i];
      if (!pair) return;
      const driving = c.state === 'drive';
      const spin = Math.floor(c.t / 3) % 2;
      // El cuadro "back" es la cola: va del lado contrario a la marcha.
      const [back, front] = pair;
      const flip = c.dir < 0;
      back.setVisible(driving).setFrame(`carBack${spin}`).setFlipX(flip).setPosition(Math.round(c.carX - c.dir * 16), c.floor);
      front.setVisible(driving).setFrame(`carFront${spin}`).setFlipX(flip).setPosition(Math.round(c.carX + c.dir * 16), c.floor);
    });
    this.renderFx(world, ticks);
    this.renderLoose(world, ticks);
    this.renderSparkles();
  }

  /** Luces del auto que viene (aviso) y filtraciones: gotas o chorro. */
  private renderFx(world: ObjectWorld, ticks: number): void {
    const g = this.fx;
    if (!g) return;
    g.clear();
    const steady = reduceFlashes();
    for (const c of world.cars) {
      if (c.state !== 'warn') continue;
      const pulse = steady ? 0.35 : 0.2 + 0.25 * (Math.floor(ticks / 6) % 2);
      const x = c.entryX;
      const reach = c.dir * 90;
      const y = c.floor - 9;
      g.fillStyle(0xfff2a0, pulse).fillTriangle(x, y - 2, x + reach, y - 16, x + reach, y + 8);
      g.fillStyle(0xffffe0, 0.9).fillRect(x - 2, y - 2, 4, 4);
    }
    for (const l of world.leaks) {
      // Grieta en el techo.
      g.fillStyle(0x3a4c5c, 1).fillRect(l.x - 5, l.top, 10, 2);
      g.fillStyle(0x7ab8d8, 1).fillRect(l.x - 2, l.top + 2, 4, 1);
      if (l.state === 'drip') {
        // Gotas que caen, cada vez más seguidas al acercarse el chorro.
        const every = l.timer < 40 ? 10 : 24;
        for (let k = 0; k < 3; k++) {
          const age = (l.t + k * every) % (every * 3);
          const y = l.top + 3 + age * age * 0.12;
          if (y < l.floor) g.fillStyle(0x9fd8f4, 1).fillRect(l.x - 1, Math.floor(y), 2, 3);
        }
        continue;
      }
      const w = OBJ.leak.halfWidth;
      g.fillStyle(0x5aa8d8, 0.85).fillRect(l.x - w, l.top + 2, w * 2, l.floor - l.top - 2);
      for (let k = 0; k < 3; k++) {
        const sx = l.x - w + 2 + k * 4;
        const off = (l.t * 5 + k * 13) % 24;
        g.fillStyle(0xd8f2ff, 0.9);
        for (let y = l.top + 4 + off - 24; y < l.floor; y += 24) if (y > l.top + 2) g.fillRect(sx, y, 1, 8);
      }
      // Salpicadura en el piso.
      g.fillStyle(0xbfe6fa, 0.9);
      for (let k = -2; k <= 2; k++) g.fillRect(l.x + k * 4 + ((l.t >> 2) % 2), l.floor - 3 - (2 - Math.abs(k)) * 2, 2, 2);
    }
  }

  private renderLoose(world: ObjectWorld, ticks: number): void {
    while (this.loose.length < world.loose.length) this.loose.push(this.add(0, 0, 'croqueta0', DEPTH.front));
    const frame = `croqueta${Math.floor(ticks / 4) % 3}`;
    this.loose.forEach((img, i) => {
      const c = world.loose[i];
      const steady = reduceFlashes();
      const visible = c !== undefined && !(c.blinking && !steady && ticks % 4 < 2);
      img.setVisible(visible).setAlpha(c?.blinking && steady ? STEADY_ALPHA : 1);
      if (c) img.setFrame(frame).setPosition(Math.floor(c.x), Math.floor(c.y) + HALF);
    });
  }

  private renderSparkles(): void {
    for (const s of this.sparkles) {
      s.age++;
      s.image.setFrame(`sparkle${Math.min(2, Math.floor(s.age / 5))}`);
    }
    for (const s of this.sparkles.filter((s) => s.age >= 15)) s.image.destroy();
    this.sparkles = this.sparkles.filter((s) => s.age < 15);
    this.images = this.images.filter((g) => g.active);
  }

  private build(world: ObjectWorld): void {
    for (const g of this.images) g.destroy();
    for (const img of this.loose) img.destroy();
    this.images = [];
    this.loose = [];
    this.world = world;
    this.builtFrom = world.croquetas;

    // Rampas: cuñas dibujadas con polígonos.
    const g = this.scene.add.graphics().setDepth(DEPTH.back);
    this.images.push(g);
    for (const r of world.ramps) {
      const b = r.bounds;
      const low = r.dir > 0 ? b.x0 : b.x1;
      const high = r.dir > 0 ? b.x1 : b.x0;
      g.fillStyle(0x3c4050, 1).fillTriangle(low, b.y1, high, b.y1, high, b.y0);
      g.lineStyle(2, 0xffd23f, 1).lineBetween(low, b.y1 - 1, high, b.y0 + 1);
      g.lineStyle(1, 0x2a1c24, 1).strokeTriangle(low, b.y1, high, b.y1, high, b.y0);
    }

    this.croquetas = world.croquetas.map((c) => this.add(c.x, c.y + HALF, 'croqueta0', DEPTH.front));
    this.monitors = world.monitors.map((m) => this.add(m.x, m.floorY, `monitor_${m.kind}`, DEPTH.back));
    this.icons = world.monitors.map((m) => this.add(m.x, m.floorY, `icon_${m.kind}`, DEPTH.effects).setVisible(false));
    this.springs = world.springs.map((s) => {
      const img = this.add(s.x, s.y, 'spring_yellow0', DEPTH.back);
      // El lateral está dibujado empujando a la izquierda.
      return s.dir === 'right' ? img.setFlipX(true) : img;
    });
    this.boosters = world.boosters.map((b) => this.add(b.x, b.y, 'booster0', DEPTH.back).setFlipX(b.dir < 0));
    for (const s of world.spikes) {
      for (let x = s.bounds.x0; x < s.bounds.x1; x += CHUNK) this.add(x + CHUNK / 2, s.y, 'spikes', DEPTH.back);
    }
    this.platforms = world.platforms.map((p) => {
      const n = Math.ceil(p.width / CHUNK);
      return Array.from({ length: n }, () => this.add(0, 0, 'plank', DEPTH.back));
    });
    this.bridges = world.bridges.map((b) => b.planks.map((p) => this.add(p.x + CHUNK / 2, p.bounds.y1, 'bridgePlank', DEPTH.back)));
    this.bowls = world.bowls.map((b) => this.add(b.x, b.y, 'bowl0', DEPTH.back));
    this.cars = world.cars.map((c) => [this.add(0, c.floor, 'carBack0', DEPTH.front), this.add(0, c.floor, 'carFront0', DEPTH.front)]);
    this.fx = this.scene.add.graphics().setDepth(DEPTH.front);
    this.images.push(this.fx);
    this.falling = world.bowls.map(() => Array.from({ length: FALLING_KIBBLES }, () => this.add(0, 0, 'fallingKibble', DEPTH.back)));
  }

  private add(x: number, y: number, frame: string, depth: number): Phaser.GameObjects.Image {
    const sheet = objectsSheet();
    const img = this.scene.add
      .image(x, y, this.key, frame)
      .setOrigin(sheet.originX / sheet.frameWidth, sheet.originY / sheet.frameHeight)
      .setDepth(depth);
    this.images.push(img);
    return img;
  }
}
