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
  /** Toldos, semáforos y baldosas (detrás de los personajes). */
  private street: Phaser.GameObjects.Graphics | null = null;
  private carts: Phaser.GameObjects.Image[] = [];
  private crossCars: [Phaser.GameObjects.Image, Phaser.GameObjects.Image][][] = [];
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
    world.carts.forEach((c, i) => this.carts[i]?.setPosition(Math.round(c.x), c.floor).setFrame(`cart${Math.floor(c.spin / 4) % 2}`));
    world.crosswalks.forEach((c, i) => {
      const pool = this.crossCars[i];
      if (!pool) return;
      while (pool.length < c.cars.length) pool.push([this.add(0, c.floor, 'carBack0', DEPTH.front), this.add(0, c.floor, 'carFront0', DEPTH.front)]);
      const spin = Math.floor(c.t / 3) % 2;
      pool.forEach(([back, front], k) => {
        const x = c.cars[k];
        const on = x !== undefined;
        back.setVisible(on);
        front.setVisible(on);
        if (x === undefined) return;
        const flip = c.dir < 0;
        back.setFrame(`carBack${spin}`).setFlipX(flip).setPosition(Math.round(x - c.dir * 16), c.floor);
        front.setFrame(`carFront${spin}`).setFlipX(flip).setPosition(Math.round(x + c.dir * 16), c.floor);
      });
    });
    this.renderStreet(world, ticks);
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

  /** Toldos a rayas (se hunden al rebotar), semáforos y las salpicaduras de las baldosas. */
  private renderStreet(world: ObjectWorld, ticks: number): void {
    const g = this.street;
    if (!g) return;
    g.clear();
    for (const z of world.ziplines) {
      // Postes en las dos puntas, el cable y la roldana con su manillar.
      for (const [px, py] of [
        [z.x0, z.y0],
        [z.x1, z.y1],
      ] as const) {
        g.fillStyle(0x1a1424, 1).fillRect(px - 2, py - 3, 5, 26);
        g.fillStyle(0x6a7080, 1).fillRect(px - 1, py - 2, 3, 24);
      }
      g.lineStyle(3, 0x1a1424, 1).lineBetween(z.x0, z.y0, z.x1, z.y1);
      g.lineStyle(1, 0xb8c0d0, 1).lineBetween(z.x0, z.y0, z.x1, z.y1);
      const hx = Math.round(z.handleX);
      const hy = Math.round(z.handleY);
      g.fillStyle(0x1a1424, 1).fillRect(hx - 4, hy - 4, 9, 7).fillRect(hx - 1, hy + 2, 3, 8).fillRect(hx - 7, hy + 9, 15, 4);
      g.fillStyle(0xe8503f, 1).fillRect(hx - 3, hy - 3, 7, 5);
      g.fillStyle(0xd8dce6, 1).fillRect(hx, hy + 3, 1, 7);
      g.fillStyle(0xffd23f, 1).fillRect(hx - 6, hy + 10, 13, 2);
    }
    this.renderPlaza(g, world, ticks);
    for (const a of world.awnings) {
      const sag = Math.round((a.anim / OBJ.awning.animFrames) * 4);
      const { x0, x1, y0 } = a.bounds;
      // Soportes hasta la pared y la tela a rayas con el borde festoneado.
      g.fillStyle(0x4a3a44, 1).fillRect(x0, y0 - 2, 2, 4).fillRect(x1 - 2, y0 - 2, 2, 4);
      for (let x = x0; x < x1; x += 8) {
        const stripe = ((x - x0) / 8) % 2 === 0;
        g.fillStyle(stripe ? 0xe8503f : 0xfff4e2, 1).fillRect(x, y0 + sag, Math.min(8, x1 - x), 6);
        g.fillStyle(stripe ? 0xb8302f : 0xd6c2a6, 1).fillRect(x + 1, y0 + sag + 6, Math.min(6, x1 - x - 1), 2);
      }
      g.fillStyle(0x2a1c24, 1).fillRect(x0, y0 + sag - 1, x1 - x0, 1);
    }
    for (const c of world.crosswalks) {
      // Poste con el semáforo peatonal: verde (caminando), titilando y rojo.
      const x = c.lightX + (c.dir > 0 ? -14 : 10);
      const y = c.floor - 46;
      g.fillStyle(0x3c4050, 1).fillRect(x + 1, y + 18, 2, 28);
      g.fillStyle(0x2a1c24, 1).fillRect(x - 3, y - 1, 10, 20);
      g.fillStyle(0x1c1f2a, 1).fillRect(x - 2, y, 8, 18);
      const blinkOn = reduceFlashes() || Math.floor(ticks / 8) % 2 === 0;
      const red = c.state === 'traffic';
      const green = c.state === 'walk' || (c.state === 'blink' && blinkOn);
      g.fillStyle(red ? 0xff4a3a : 0x5a2a2a, 1).fillRect(x - 1, y + 2, 6, 6);
      g.fillStyle(green ? 0x6af0a0 : 0x1e4a34, 1).fillRect(x - 1, y + 10, 6, 6);
    }
    for (const t of world.tiles) {
      // La baldosa floja: más oscura, rajada y con agua en las juntas.
      g.fillStyle(0x9a8a74, 1).fillRect(t.x, t.floor, OBJ.tile.width, 5);
      g.fillStyle(0xc8b89e, 1).fillRect(t.x + 1, t.floor, OBJ.tile.width - 2, 4);
      g.fillStyle(0x7a6a5e, 1).fillRect(t.x + 4, t.floor + 1, 4, 1).fillRect(t.x + 8, t.floor + 2, 4, 1);
      g.fillStyle(0x8ab4d0, 1).fillRect(t.x, t.floor + 4, 3, 1).fillRect(t.x + OBJ.tile.width - 3, t.floor + 4, 3, 1);
      if (t.splash <= 0) continue;
      const k = OBJ.tile.splash - t.splash;
      g.fillStyle(0x8a9aa8, 0.9);
      for (let d = -2; d <= 2; d++) {
        const px = t.x + OBJ.tile.width / 2 + d * 4 + d * k * 0.6;
        const py = t.floor - 2 - (3 - Math.abs(d)) * k * 0.9 + k * k * 0.08;
        if (py < t.floor) g.fillRect(Math.round(px), Math.round(py), 2, 2);
      }
    }
  }

  /** Juegos de la plaza (hamacas, subibajas, arenero), mangueras y perros tras la reja. */
  private renderPlaza(g: Phaser.GameObjects.Graphics, world: ObjectWorld, ticks: number): void {
    const ink = 0x231a26;
    for (const s of world.slippers) {
      // Pantufla gigante: suela, felpa acolchada, la boca del pie atrás y el pompón en la punta.
      const L = OBJ.slipper.length;
      const x = Math.round(s.x);
      const top = Math.round(s.top);
      const bottom = Math.round(s.floor - s.lift);
      const toe = s.dir > 0 ? x + L : x;
      if (s.lift > 0) g.fillStyle(0x000000, 0.18).fillEllipse(x + L / 2, s.floor - 1, L * (1 - s.lift / 80), 5);
      g.fillStyle(ink, 1).fillRoundedRect(x - 1, top - 1, L + 2, bottom - top + 2, 9);
      g.fillStyle(0x4a2e22, 1).fillRoundedRect(x, bottom - 7, L, 7, 3);
      g.fillStyle(0x7a8ed0, 1).fillRoundedRect(x, top, L, bottom - top - 6, 8);
      g.fillStyle(0xa8bcf0, 1).fillRoundedRect(x + 3, top + 1, L - 6, 5, 3);
      g.fillStyle(0x5a6aa8, 1).fillRect(x + 4, bottom - 10, L - 8, 2);
      // La boca (del lado del talón) con la plantilla.
      const hx = s.dir > 0 ? x + 6 : x + L - 30;
      g.fillStyle(ink, 1).fillRoundedRect(hx, top + 1, 24, 6, 3);
      g.fillStyle(0xe8d8b8, 1).fillRoundedRect(hx + 2, top + 3, 20, 3, 2);
      // Pompón.
      const px = toe - s.dir * 14;
      g.fillStyle(ink, 1).fillCircle(px, top + 1, 6);
      g.fillStyle(0xfff4e2, 1).fillCircle(px, top + 1, 5);
      g.fillStyle(0xd8c8e0, 1).fillRect(px - 2, top + 2, 4, 2);
    }
    for (const s of world.sandpits) {
      // Borde de madera y la arena con granitos.
      const w = s.x1 - s.x0;
      g.fillStyle(ink, 1).fillRect(s.x0 - 3, s.floor - 7, w + 6, 8);
      g.fillStyle(0x9a6234, 1).fillRect(s.x0 - 2, s.floor - 6, 4, 6).fillRect(s.x1 - 2, s.floor - 6, 4, 6);
      g.fillStyle(0xf0d38a, 1).fillRect(s.x0 + 2, s.floor - 4, w - 4, 4);
      g.fillStyle(0xd2ac62, 1);
      for (let x = s.x0 + 5; x < s.x1 - 4; x += 7) g.fillRect(x, s.floor - 2 - ((x >> 3) % 2), 1, 1);
    }
    for (const s of world.swings) {
      // Caño de arriba con patas en V, las cadenas y el asiento.
      const leg = OBJ.swing.chain + OBJ.swing.seatClearance;
      g.fillStyle(ink, 1).fillRect(s.x - 30, s.top - 3, 61, 5);
      g.lineStyle(3, ink, 1).lineBetween(s.x - 28, s.top, s.x - 36, s.top + leg).lineBetween(s.x + 28, s.top, s.x + 36, s.top + leg);
      g.lineStyle(1, 0xe8503f, 1).lineBetween(s.x - 28, s.top, s.x - 36, s.top + leg).lineBetween(s.x + 28, s.top, s.x + 36, s.top + leg);
      g.fillStyle(0xe8503f, 1).fillRect(s.x - 29, s.top - 2, 59, 3);
      const sx = Math.round(s.seatX);
      const sy = Math.round(s.seatY);
      g.lineStyle(1, 0x8890a0, 1).lineBetween(s.x - 6, s.top, sx - 7, sy).lineBetween(s.x + 6, s.top, sx + 7, sy);
      g.fillStyle(ink, 1).fillRect(sx - 9, sy - 1, 19, 5);
      g.fillStyle(0xffd23f, 1).fillRect(sx - 8, sy, 17, 2);
    }
    for (const s of world.seesaws) {
      // Eje y tabla inclinada (se balancea un poco al dar vuelta).
      const k = OBJ.seesaw;
      const flip = s.anim / k.animFrames;
      // tilt: −1 = punta izquierda abajo, 1 = derecha abajo; al dar vuelta pasa de uno al otro.
      const tilt = s.down * (1 - 2 * flip);
      const mid = s.floor - k.rise / 2 - 2;
      const leftY = mid - tilt * (k.rise / 2);
      const rightY = mid + tilt * (k.rise / 2);
      g.fillStyle(ink, 1).fillTriangle(s.x - 8, s.floor, s.x + 8, s.floor, s.x, s.floor - k.rise / 2 - 2);
      g.fillStyle(0x3a9a5a, 1).fillTriangle(s.x - 6, s.floor - 1, s.x + 6, s.floor - 1, s.x, s.floor - k.rise / 2);
      g.lineStyle(5, ink, 1).lineBetween(s.x - k.halfLength, leftY, s.x + k.halfLength, rightY);
      g.lineStyle(3, 0x3a7ad8, 1).lineBetween(s.x - k.halfLength, leftY, s.x + k.halfLength, rightY);
      for (const [hx, hy] of [
        [s.x - k.halfLength + 5, leftY],
        [s.x + k.halfLength - 5, rightY],
      ] as const) g.fillStyle(ink, 1).fillRect(hx - 1, hy - 7, 3, 6);
    }
    const steady = reduceFlashes();
    for (const h of world.hoses) {
      // Manguera enrollada en el pasto con la punta para arriba; gotas de aviso; chorro.
      g.fillStyle(ink, 1).fillRect(h.x - 12, h.floor - 4, 16, 4).fillRect(h.x - 2, h.floor - 9, 5, 9);
      g.fillStyle(0x3aa85a, 1).fillRect(h.x - 11, h.floor - 3, 14, 2).fillRect(h.x - 1, h.floor - 8, 3, 7);
      g.fillStyle(0xffd23f, 1).fillRect(h.x - 1, h.floor - 10, 3, 2);
      if (h.state === 'warn') {
        const bob = (h.t >> 2) % 3;
        g.fillStyle(0x9fd8f4, 1).fillRect(h.x - 3, h.floor - 13 - bob, 2, 2).fillRect(h.x + 2, h.floor - 12 - ((bob + 1) % 3), 2, 2);
      } else if (h.state === 'spray') {
        const w = OBJ.hose.halfWidth;
        const top = h.floor - h.height;
        g.fillStyle(0x5aa8d8, steady ? 0.7 : 0.8).fillRect(h.x - w + 3, top + 6, 2 * w - 6, h.height - 16);
        g.fillStyle(0xd8f2ff, 0.9);
        for (let k = 0; k < 3; k++) {
          const off = (h.t * 6 + k * 11) % 20;
          for (let y = h.floor - 12 - off; y > top + 6; y -= 20) g.fillRect(h.x - w + 4 + k * 4, y, 1, 7);
        }
        for (let k = -2; k <= 2; k++) g.fillRect(h.x + k * 4, top + 4 + Math.abs(k) * 2 + ((h.t >> 2) % 2), 2, 2);
      }
    }
    for (const d of world.dogs) {
      // La reja (barrotes con lanzas) y, detrás, el perro (de frente si duerme, corriendo si ladra).
      const top = d.floor - 34;
      const run = d.state === 'alert';
      const px = Math.round(d.x);
      const step = run ? (Math.floor(d.t / 4) % 2) : 0;
      const body = 0x8a5a34;
      const dark = 0x5a3820;
      if (run) {
        g.fillStyle(ink, 1).fillRect(px - 12, d.floor - 16, 24, 11).fillRect(px + d.facing * 8 - 5, d.floor - 22, 11, 10);
        g.fillStyle(body, 1).fillRect(px - 11, d.floor - 15, 22, 9).fillRect(px + d.facing * 8 - 4, d.floor - 21, 9, 8);
        g.fillStyle(dark, 1).fillRect(px + d.facing * 8 - (d.facing > 0 ? 4 : -2), d.floor - 21, 3, 5);
        g.fillStyle(ink, 1).fillRect(px - 9 + step * 3, d.floor - 6, 3, 6).fillRect(px + 6 - step * 3, d.floor - 6, 3, 6);
        g.fillStyle(ink, 1).fillRect(px + d.facing * 12, d.floor - 18, 2, 2);
        if (d.barkTime < 20 || Math.floor(d.t / 10) % 3 === 0) {
          // "¡Guau!": marquitas de ladrido.
          const bx = px + d.facing * 16;
          g.fillStyle(0xfff4e2, 1).fillRect(bx, d.floor - 26, 2, 2).fillRect(bx + d.facing * 4, d.floor - 29, 2, 2).fillRect(bx + d.facing * 4, d.floor - 22, 2, 2);
        }
      } else {
        // Durmiendo enroscado.
        g.fillStyle(ink, 1).fillEllipse(px, d.floor - 5, 26, 12);
        g.fillStyle(body, 1).fillEllipse(px, d.floor - 5, 23, 9);
        g.fillStyle(dark, 1).fillRect(px - 8, d.floor - 8, 5, 3);
        if (Math.floor(ticks / 40) % 2 === 0) g.fillStyle(0xfff4e2, 0.8).fillRect(px + 6, d.floor - 16, 3, 1).fillRect(px + 8, d.floor - 20, 3, 1);
      }
      // Reja adelante del perro.
      g.fillStyle(ink, 1).fillRect(d.x0, top, d.x1 - d.x0, 3).fillRect(d.x0, d.floor - 6, d.x1 - d.x0, 2);
      for (let x = d.x0; x <= d.x1; x += 6) {
        g.fillStyle(ink, 1).fillRect(x, top - 3, 2, d.floor - top + 3);
        g.fillStyle(0x4a5868, 1).fillRect(x, top - 2, 1, d.floor - top + 2);
      }
      g.fillStyle(0xd8dce6, 1).fillRect(d.x0, top + 1, d.x1 - d.x0, 1);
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
    // Sendas peatonales: asfalto con rayas blancas (fijas), sobre el cordón de la vereda.
    for (const c of world.crosswalks) {
      g.fillStyle(0x2b1d2e, 1).fillRect(c.x0, c.floor, c.x1 - c.x0, 8);
      g.fillStyle(0x5a5664, 1).fillRect(c.x0 + 1, c.floor, c.x1 - c.x0 - 2, 7);
      for (let x = c.x0 + 6; x < c.x1 - 10; x += 14) {
        g.fillStyle(0xf4f0e6, 1).fillRect(x, c.floor, 8, 6);
        g.fillStyle(0xc8c4bc, 1).fillRect(x, c.floor + 5, 8, 1);
      }
    }
    // Los carritos andan sobre un tablón de obra (de punta a punta de su recorrido).
    for (const c of world.carts) {
      const x0 = c.x0 - OBJ.cart.halfWidth - 8;
      const x1 = c.x1 + OBJ.cart.halfWidth + 8;
      g.fillStyle(0x2b1d2e, 1).fillRect(x0, c.floor, x1 - x0, 6);
      g.fillStyle(0xb47c4e, 1).fillRect(x0 + 1, c.floor + 1, x1 - x0 - 2, 4);
      g.fillStyle(0xe0a874, 1).fillRect(x0 + 1, c.floor + 1, x1 - x0 - 2, 1);
      for (let x = x0 + 12; x < x1 - 4; x += 24) g.fillStyle(0x845634, 1).fillRect(x, c.floor + 2, 1, 3);
    }
    this.carts = world.carts.map((c) => this.add(c.x, c.floor, 'cart0', DEPTH.back));
    this.crossCars = world.crosswalks.map(() => []);
    this.street = this.scene.add.graphics().setDepth(DEPTH.back);
    this.images.push(this.street);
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
