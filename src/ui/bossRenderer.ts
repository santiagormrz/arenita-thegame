import type Phaser from 'phaser';
import { reduceFlashes, STEADY_ALPHA } from './flashes';
import { bossSheet } from '../art/sprites/boss';
import type { BossBase } from '../entities/bosses/Boss';
import { HarpoonBoat } from '../entities/bosses/HarpoonBoat';
import { Mower } from '../entities/bosses/Mower';
import { MOWER_BASE, TRUCK_BASE, TRUCK_LEFT, BOSS_FRAME_W } from '../art/sprites/boss';
import { Truck } from '../entities/bosses/Truck';
import { BUS, TRUCK } from '../entities/bosses/bossConstants';
import { Bus } from '../entities/bosses/Bus';
import { BUS_BASE } from '../art/sprites/boss';

/** El jefe va con los personajes; el agua (más adelante) tapa la parte hundida del casco. */
const DEPTH = { boat: 1.4, pilot: 1.6, harpoon: 2.5 } as const;
const ROPE_COLOR = 0xe8dcc0;
const ROPE_SHADE = 0x8a7a64;
/** Titileo al recibir un golpe y del aviso antes de disparar (frames). */
const BLINK = 3;
const AIM_BLINK = 6;
/** Rayas de la ruta del camión: cada cuánto (px); la mitad es raya. */
const ROAD_DASH = 40;

/** Dibuja a La Aspiradora en su máquina: la lancha (casco, arpón, soga) o la cortadora (y sus terrones). */
export class BossRenderer {
  private readonly key = bossSheet().key;
  private readonly boat: Phaser.GameObjects.Image;
  private readonly pilot: Phaser.GameObjects.Image;
  private readonly harpoon: Phaser.GameObjects.Image;
  private readonly rope: Phaser.GameObjects.Graphics;
  private readonly mower: Phaser.GameObjects.Image;
  private readonly clumps: Phaser.GameObjects.Image[] = [];
  private readonly truck: Phaser.GameObjects.Image;
  private readonly bus: Phaser.GameObjects.Image;
  private readonly cones: Phaser.GameObjects.Image[] = [];
  private readonly tires: Phaser.GameObjects.Image[] = [];
  /** Rayas de la ruta (abajo de los personajes). */
  private readonly road: Phaser.GameObjects.Graphics;

  constructor(private readonly scene: Phaser.Scene) {
    this.boat = scene.add.image(0, 0, this.key, 'boat').setDepth(DEPTH.boat).setVisible(false);
    this.pilot = scene.add.image(0, 0, this.key, 'pilot').setDepth(DEPTH.pilot).setVisible(false);
    this.harpoon = scene.add.image(0, 0, this.key, 'harpoon').setDepth(DEPTH.harpoon).setVisible(false);
    this.rope = scene.add.graphics().setDepth(DEPTH.harpoon - 0.1);
    this.mower = scene.add.image(0, 0, this.key, 'mower0').setDepth(DEPTH.boat).setVisible(false);
    this.truck = scene.add.image(0, 0, this.key, 'truck0').setDepth(DEPTH.boat).setVisible(false);
    this.bus = scene.add.image(0, 0, this.key, 'bus0').setDepth(DEPTH.boat).setVisible(false);
    this.road = scene.add.graphics().setDepth(0.4);
  }

  render(b: BossBase | null, ticks: number): void {
    this.rope.clear();
    this.road.clear();
    if (!(b instanceof Bus)) {
      this.bus.setVisible(false);
      for (const c of this.cones) c.setVisible(false);
    }
    if (!(b instanceof Truck)) {
      this.truck.setVisible(false);
      for (const t of this.tires) t.setVisible(false);
    }
    if (b instanceof HarpoonBoat) {
      this.mower.setVisible(false);
      this.renderBoat(b, ticks);
    } else if (b instanceof Bus) {
      for (const o of [this.boat, this.harpoon, this.mower]) o.setVisible(false);
      for (const c of this.clumps) c.setVisible(false);
      this.renderBus(b, ticks);
    } else if (b instanceof Truck) {
      for (const o of [this.boat, this.harpoon, this.mower]) o.setVisible(false);
      for (const c of this.clumps) c.setVisible(false);
      this.renderTruck(b, ticks);
    } else {
      for (const o of [this.boat, this.harpoon]) o.setVisible(false);
      this.renderMower(b instanceof Mower ? b : null, ticks);
    }
  }

  /** El colectivo, los faros del bocinazo, La Aspiradora en la escotilla y los conos. */
  private renderBus(b: Bus, ticks: number): void {
    const visible = b.visible;
    this.bus.setVisible(visible);
    for (const c of this.cones) c.setVisible(false);
    if (!visible) {
      this.pilot.setVisible(false);
      return;
    }
    const floor = b.arena.floor;
    const moving = b.phase === 'intro' || b.phase === 'escape' || (b.engaged && b.mode === 'charge');
    const spin = moving ? Math.floor(ticks / 3) % 2 : 0;
    const shake = b.honking ? (ticks % 4 < 2 ? 1 : -1) : b.phase === 'defeated' ? (ticks % 6 < 3 ? 1 : 0) : 0;
    this.bus.setFrame(`bus${spin}`).setPosition(Math.round(b.x) + shake, floor - BUS_BASE).setFlipX(b.facing < 0);
    // Faros del bocinazo (aviso): titilan, fijos con "reducir destellos".
    if (b.honking && (reduceFlashes() || Math.floor(ticks / 5) % 2 === 0)) {
      const fx = b.x + b.facing * (BUS.bodyHalfWidth + 2);
      this.rope.fillStyle(0xfff2a0, 0.35).fillTriangle(fx, floor - 17, fx + b.facing * 70, floor - 32, fx + b.facing * 70, floor - 2);
      this.rope.fillStyle(0xffffe0, 1).fillRect(fx - 2, floor - 19, 4, 4);
    }
    if (b.hatch > 0.2 || b.phase === 'escape') this.pilotPose(b, false, ticks, b.pilotX, b.pilotY, b.facing > 0);
    else this.pilot.setVisible(false);
    while (this.cones.length < b.cones.length) this.cones.push(this.scene.add.image(0, 0, this.key, 'cone').setDepth(DEPTH.harpoon));
    b.cones.forEach((c, i) => this.cones[i]?.setVisible(true).setPosition(Math.round(c.x), Math.round(c.y)).setAngle((ticks * 14 * Math.sign(c.vx || 1)) % 360));
  }

  /** El camión, las cubiertas, las luces de freno y las rayas de la ruta que corre. */
  private renderTruck(b: Truck, ticks: number): void {
    const visible = b.visible;
    const floor = b.arena.floor;
    // Rayas de la ruta: se mueven con lo recorrido (también antes y después de la pelea).
    if (b.travelled > 0 && b.phase !== 'gone') {
      const off = b.travelled % ROAD_DASH;
      for (let x = b.arena.x0 - off; x < b.arena.x1; x += ROAD_DASH) {
        const x0 = Math.max(b.arena.x0, Math.round(x));
        const x1 = Math.min(b.arena.x1, Math.round(x + ROAD_DASH / 2));
        if (x1 > x0) this.road.fillStyle(0xffd23f, 1).fillRect(x0, floor + 6, x1 - x0, 2);
      }
    }
    this.truck.setVisible(visible);
    for (const t of this.tires) t.setVisible(false);
    if (!visible) {
      this.pilot.setVisible(false);
      return;
    }
    const spin = b.scroll > 0 || b.phase === 'escape' ? Math.floor(ticks / 3) % 2 : 0;
    const open = b.door > 0.5;
    const shake = b.phase === 'defeated' ? (ticks % 6 < 3 ? 1 : 0) : 0;
    // El camión ocupa del x TRUCK_LEFT al final del cuadro: se corre para que su centro quede en b.x.
    const left = Math.round(b.x - TRUCK.bodyHalfWidth) - TRUCK_LEFT;
    this.truck
      .setFrame(`${open ? 'truckOpen' : 'truck'}${spin}`)
      .setPosition(left + BOSS_FRAME_W / 2 + shake, floor - TRUCK_BASE)
      .setFlipX(false);
    // Luces de freno: titilan como aviso (fijas con "reducir destellos").
    if (b.braking && (reduceFlashes() || Math.floor(ticks / 5) % 2 === 0)) {
      this.rope.fillStyle(0xff3a2a, 1).fillRect(left + TRUCK_LEFT, floor - 16, 3, 5);
      this.rope.fillStyle(0xff8a6a, 0.35).fillCircle(left + TRUCK_LEFT, floor - 14, 7);
    }
    const shown = (b.engaged && b.mode === 'lean') || b.phase === 'defeated' || b.phase === 'escape';
    if (shown) this.pilotPose(b, false, ticks, b.pilotX, b.pilotY, false);
    else this.pilot.setVisible(false);
    while (this.tires.length < b.tires.length) this.tires.push(this.scene.add.image(0, 0, this.key, 'tire').setDepth(DEPTH.harpoon));
    b.tires.forEach((t, i) => this.tires[i]?.setVisible(true).setPosition(Math.round(t.x), Math.round(t.y)).setAngle((-t.spin * 8) % 360));
  }

  /** La pose de La Aspiradora (igual en las dos máquinas). */
  private pilotPose(b: BossBase, warning: boolean, ticks: number, x: number, y: number, flip: boolean): void {
    let frame = 'pilot';
    if (b.phase === 'escape') frame = `pilotFly${Math.floor(ticks / 3) % 2}`;
    else if (b.phase === 'defeated' || (b.invulnerable > 0 && b.engaged)) frame = 'pilotHurt';
    else if (warning && Math.floor(ticks / AIM_BLINK) % 2 === 0) frame = 'pilotAim';
    const hit = b.engaged && b.invulnerable > 0;
    const steady = reduceFlashes();
    const blink = hit && !steady && Math.floor(ticks / BLINK) % 2 === 0;
    const shake = b.phase === 'defeated' ? (ticks % 4 < 2 ? 1 : -1) : 0;
    this.pilot
      .setFrame(frame)
      .setPosition(Math.round(x) + shake, Math.round(y))
      .setFlipX(flip)
      .setVisible(!blink)
      .setAlpha(hit && steady ? STEADY_ALPHA : 1);
  }

  private renderMower(b: Mower | null, ticks: number): void {
    const visible = b?.visible ?? false;
    this.mower.setVisible(visible);
    this.pilot.setVisible(visible);
    for (const c of this.clumps) c.setVisible(false);
    if (!b || !visible) return;
    const flip = b.facing > 0;
    const moving = b.engaged && b.mode !== 'crash';
    const frame = moving ? `mower${Math.floor(ticks / 2) % 3}` : 'mower0';
    const shake = b.revving ? (ticks % 4 < 2 ? 1 : -1) : b.phase === 'defeated' ? (ticks % 6 < 3 ? 1 : 0) : 0;
    this.mower
      .setFrame(frame)
      .setPosition(Math.round(b.x) + shake, Math.round(b.floorY) - MOWER_BASE)
      .setFlipX(flip)
      .setAngle(-b.slopeAngle);
    this.pilotPose(b, b.revving, ticks, b.pilotX, b.pilotY, flip);
    // Mareada después de estrolarse: estrellitas.
    if (b.engaged && b.mode === 'crash') {
      for (let i = 0; i < 3; i++) {
        const a = ticks * 0.12 + (i * Math.PI * 2) / 3;
        const sx = Math.round(b.pilotX + Math.cos(a) * 14);
        const sy = Math.round(b.pilotY - 16 + Math.sin(a) * 3);
        this.rope.fillStyle(Math.sin(a) > 0 ? 0xffe066 : 0xc8a040, 1).fillRect(sx - 1, sy, 3, 1).fillRect(sx, sy - 1, 1, 3);
      }
    }
    while (this.clumps.length < b.clumps.length) this.clumps.push(this.scene.add.image(0, 0, this.key, 'clump').setDepth(DEPTH.harpoon));
    b.clumps.forEach((c, i) => this.clumps[i]?.setVisible(true).setPosition(Math.round(c.x), Math.round(c.y)).setAngle((ticks * 12) % 360));
  }

  private renderBoat(b: HarpoonBoat, ticks: number): void {
    const visible = b?.visible ?? false;
    for (const o of [this.boat, this.pilot, this.harpoon]) o.setVisible(visible);
    if (!visible) return;
    const flip = b.facing > 0;
    this.boat.setPosition(Math.round(b.x), Math.round(b.deckY)).setFlipX(flip);
    this.pilotPose(b, b.aiming, ticks, b.pilotX, b.pilotY, flip);

    const out = b.harpoon !== 'none';
    this.harpoon.setVisible(out);
    if (!out) return;
    this.harpoon.setPosition(Math.round(b.hx), Math.round(b.hy)).setFlipX(b.hdir > 0);
    // La soga va del cañón a la cola del arpón.
    const fromX = Math.round(b.pilotX + b.hdir * 24);
    const fromY = Math.round(b.pilotY - 11);
    const toX = Math.round(b.hx - b.hdir * 12);
    const toY = Math.round(b.hy);
    this.rope.lineStyle(1, ROPE_SHADE, 1).lineBetween(fromX, fromY + 1, toX, toY + 1);
    this.rope.lineStyle(1, ROPE_COLOR, 1).lineBetween(fromX, fromY, toX, toY);
  }
}
