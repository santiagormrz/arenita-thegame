import type Phaser from 'phaser';
import { reduceFlashes, STEADY_ALPHA } from './flashes';
import { bossSheet } from '../art/sprites/boss';
import type { BossBase } from '../entities/bosses/Boss';
import { HarpoonBoat } from '../entities/bosses/HarpoonBoat';
import { Mower } from '../entities/bosses/Mower';
import { MOWER_BASE, TRUCK_BASE, TRUCK_LEFT, BOSS_FRAME_W, BOSS_FRAME_H } from '../art/sprites/boss';
import { Truck } from '../entities/bosses/Truck';
import { BUS, TRUCK } from '../entities/bosses/bossConstants';
import { Bus } from '../entities/bosses/Bus';
import { BUS_BASE, TANK_LID } from '../art/sprites/boss';
import { FOOT_SINK, frameFeet } from '../art/sprites/feet';
import { GangBoss } from '../entities/bosses/GangBoss';
import { GANG, PLAZA } from '../entities/bosses/bossConstants';
import { PlazaVacuum, type BandCat } from '../entities/bosses/PlazaVacuum';
import { VACUUM_BASE } from '../art/sprites/boss';
import { GiantVacuum } from '../entities/bosses/GiantVacuum';
import { FINAL } from '../entities/bosses/bossConstants';
import { enemiesSheet } from '../art/sprites/enemies';

/** Patas y escalera del tanque. */
const TANK_POST = 0x5c6478;
const TANK_POST_LIGHT = 0x8c96aa;
const TANK_OUTLINE = 0x1e1418;
/** Alto del tambor del tanque (las patas van debajo). */
const TANK_DRUM = 38;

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
  private readonly tank: Phaser.GameObjects.Image;
  private readonly tankLegs: Phaser.GameObjects.Graphics;
  private readonly jefe: Phaser.GameObjects.Image;
  private readonly tejas: Phaser.GameObjects.Image[] = [];
  /** Rayas de la ruta (abajo de los personajes). */
  private readonly road: Phaser.GameObjects.Graphics;
  private readonly vacuum: Phaser.GameObjects.Image;
  /** Manguera, cabezal, cúpula, bolsa y la succión. */
  private readonly hose: Phaser.GameObjects.Graphics;
  private readonly dust: Phaser.GameObjects.Image[] = [];
  private readonly band: Phaser.GameObjects.Image[] = [];
  /** Del origen a la base del dibujo, por cuadro (para pararlos justo sobre el piso). */
  private readonly bossFeet = frameFeet(bossSheet());
  private readonly enemyFeet = frameFeet(enemiesSheet());

  constructor(private readonly scene: Phaser.Scene) {
    this.boat = scene.add.image(0, 0, this.key, 'boat').setDepth(DEPTH.boat).setVisible(false);
    this.pilot = scene.add.image(0, 0, this.key, 'pilot').setDepth(DEPTH.pilot).setVisible(false);
    this.harpoon = scene.add.image(0, 0, this.key, 'harpoon').setDepth(DEPTH.harpoon).setVisible(false);
    this.rope = scene.add.graphics().setDepth(DEPTH.harpoon - 0.1);
    this.mower = scene.add.image(0, 0, this.key, 'mower0').setDepth(DEPTH.boat).setVisible(false);
    this.truck = scene.add.image(0, 0, this.key, 'truck0').setDepth(DEPTH.boat).setVisible(false);
    this.bus = scene.add.image(0, 0, this.key, 'bus0').setDepth(DEPTH.boat).setVisible(false);
    this.road = scene.add.graphics().setDepth(0.4);
    this.tankLegs = scene.add.graphics().setDepth(0.5);
    this.tank = scene.add.image(0, 0, this.key, 'tank').setDepth(0.55).setVisible(false);
    this.jefe = scene.add.image(0, 0, this.key, 'jefe_idle').setDepth(DEPTH.pilot).setVisible(false);
    this.vacuum = scene.add.image(0, 0, this.key, 'vacuum0').setDepth(DEPTH.boat).setVisible(false);
    this.hose = scene.add.graphics().setDepth(DEPTH.boat + 0.05);
  }

  private feet(table: ReadonlyMap<string, number>, frame: string): number {
    return (table.get(frame) ?? 0) - FOOT_SINK;
  }

  /** Esconde todo (cada jefe muestra lo suyo). */
  private hideAll(): void {
    for (const o of [this.boat, this.pilot, this.harpoon, this.mower, this.truck, this.bus, this.tank, this.jefe, this.vacuum]) o.setVisible(false);
    for (const list of [this.clumps, this.cones, this.tires, this.tejas, this.dust, this.band]) for (const o of list) o.setVisible(false);
    this.tankLegs.clear();
    this.hose.clear();
  }

  render(b: BossBase | null, ticks: number): void {
    this.rope.clear();
    this.road.clear();
    this.hideAll();
    if (b instanceof GangBoss) this.renderGang(b, ticks);
    else if (b instanceof PlazaVacuum) this.renderVacuum(b, ticks);
    else if (b instanceof GiantVacuum) this.renderGiant(b, ticks);
    else if (b instanceof HarpoonBoat) this.renderBoat(b, ticks);
    else if (b instanceof Bus) this.renderBus(b, ticks);
    else if (b instanceof Truck) this.renderTruck(b, ticks);
    else this.renderMower(b instanceof Mower ? b : null, ticks);
  }

  /** La súper aspiradora: manguera y cabezal, el tacho, la cúpula con La Aspiradora, la bolsa con la banda y la pelusa. */
  private renderVacuum(b: PlazaVacuum, ticks: number): void {
    const floor = b.arena.floor;
    this.renderBand(b, ticks);
    if (!b.visible) return;
    const g = this.hose;
    const f = b.facing;
    const steady = reduceFlashes();
    const moving = b.phase === 'intro' || (b.engaged && b.mode === 'drive');
    const shake = b.revving || b.sucking ? (ticks % 4 < 2 ? 1 : -1) : b.phase === 'defeated' ? (ticks % 6 < 3 ? 1 : 0) : 0;
    const x = Math.round(b.x) + shake;
    // Bolsa atrás: se infla con la banda adentro (asoman orejitas); revienta al vencerla.
    const inside = b.band.filter((c) => c.state === 'inside').length;
    const burst = b.band.some((c) => c.state === 'free');
    const bagX = x - f * (PLAZA.bodyHalfWidth + 6);
    const bagR = 10 + inside * 2 + (inside > 0 && !steady ? Math.sin(ticks / 5) : 0);
    if (!burst) {
      g.fillStyle(TANK_OUTLINE, 1).fillCircle(bagX, floor - 14 - bagR / 2, bagR + 1);
      g.fillStyle(0xd8c8a8, 1).fillCircle(bagX, floor - 14 - bagR / 2, bagR);
      g.fillStyle(0xb8a684, 1).fillCircle(bagX - f * 3, floor - 12 - bagR / 2, bagR * 0.6);
      for (let k = 0; k < inside; k++) {
        const ex = bagX - bagR + 4 + k * ((2 * bagR - 8) / Math.max(1, inside - 1 || 1));
        const ey = floor - 14 - bagR * 1.4 + ((k * 5) % 3);
        g.fillStyle(TANK_OUTLINE, 1).fillTriangle(ex - 3, ey + 3, ex + 3, ey + 3, ex, ey - 3);
      }
    } else {
      // Jirones de la bolsa rota.
      g.fillStyle(0xd8c8a8, 1).fillRect(bagX - 6, floor - 14, 4, 6).fillRect(bagX + 2, floor - 12, 4, 4);
    }
    this.vacuum
      .setVisible(true)
      .setFrame(`vacuum${moving ? Math.floor(ticks / 3) % 2 : 0}`)
      .setPosition(x, floor - VACUUM_BASE)
      .setFlipX(f > 0);
    // Manguera de la boca al cabezal y el cabezal en el piso.
    const portX = x + f * (PLAZA.bodyHalfWidth - 2);
    const nx = Math.round(b.nozzleX) + shake;
    const ny = Math.round(b.nozzleY);
    g.lineStyle(7, TANK_OUTLINE, 1).beginPath().moveTo(portX, floor - 20).lineTo((portX + nx) / 2, floor - 26).lineTo(nx, ny - 6).strokePath();
    g.lineStyle(5, 0x8c96aa, 1).beginPath().moveTo(portX, floor - 20).lineTo((portX + nx) / 2, floor - 26).lineTo(nx, ny - 6).strokePath();
    for (let k = 1; k < 4; k++) {
      const t = k / 4;
      const hx = portX + (nx - portX) * t;
      const hy = floor - 20 + (ny - 6 - (floor - 20)) * t - 6 * Math.sin(t * Math.PI);
      g.fillStyle(0x5c6478, 1).fillRect(Math.round(hx) - 1, Math.round(hy) - 2, 2, 4);
    }
    const hw = PLAZA.nozzleHalfWidth;
    g.fillStyle(TANK_OUTLINE, 1).fillRect(nx - hw - 1, ny - 5, 2 * hw + 2, 13);
    g.fillStyle(0x9c76d4, 1).fillRect(nx - hw, ny - 4, 2 * hw, 7);
    g.fillStyle(0x4e3880, 1).fillRect(nx - hw, ny + 3, 2 * hw, 4);
    g.fillStyle(0xf6f8fc, 1).fillRect(nx - hw + 2, ny - 3, 2 * hw - 6, 1);
    // Succión: rayitas que entran al cabezal (aviso: el cabezal titila).
    if (b.revving && (steady || Math.floor(ticks / 5) % 2 === 0)) g.fillStyle(0xffe066, 1).fillRect(nx - hw, ny - 6, 2 * hw, 1);
    if (b.sucking) {
      for (let k = 0; k < 6; k++) {
        const d = ((ticks * 4 + k * 37) % 180) + 12;
        const lx = nx + f * d;
        const ly = ny - 4 - ((k * 23) % 50) * (d / 180);
        g.fillStyle(0xfff4e2, steady ? 0.5 : 0.8).fillRect(Math.round(lx), Math.round(ly), 6, 1);
      }
    }
    // La Aspiradora en la cúpula (tapa de vidrio cerrada o abierta hacia atrás).
    if (b.phase !== 'gone') this.pilotPose(b, b.revving, ticks, b.pilotX + shake, b.pilotY, f > 0);
    const dx = Math.round(b.pilotX) + shake;
    const domeY = b.roof - 1;
    if (b.lid < 0.5 && b.phase !== 'escape') {
      g.fillStyle(0xd8f0ff, 0.45).fillEllipse(dx, domeY - 8, 26, 22);
      g.fillStyle(0xffffff, 0.8).fillRect(dx - 7, domeY - 15, 3, 5);
    } else {
      g.fillStyle(0xd8f0ff, 0.6).fillEllipse(dx - f * 18, domeY - 4, 10, 18);
    }
    while (this.dust.length < b.balls.length) this.dust.push(this.scene.add.image(0, 0, this.key, 'dust').setDepth(DEPTH.harpoon));
    b.balls.forEach((d, i) => this.dust[i]?.setVisible(true).setPosition(Math.round(d.x), floor - PLAZA.ballHalfSize).setAngle((d.spin * 8) % 360));
  }

  /** La Aspiradora gigante: el robot disco, ruedas, cepillo, la cúpula, la pelusa y El Jefe que ayuda. */
  private renderGiant(b: GiantVacuum, ticks: number): void {
    const floor = b.arena.floor;
    const g = this.hose;
    const f = b.facing;
    const steady = reduceFlashes();
    const hw = FINAL.bodyHalfWidth;
    const shake = b.revving || b.mode === 'roar' || b.mode === 'jam' ? (ticks % 4 < 2 ? 1 : -1) : b.phase === 'defeated' ? (ticks % 6 < 3 ? 1 : 0) : 0;
    this.renderHelper(b, ticks);
    if (!b.visible) return;
    const x = Math.round(b.x) + shake;
    const roof = b.roof;
    const ink = TANK_OUTLINE;
    // Sombra, cuerpo acolchado, franja de arriba y paragolpes de adelante.
    g.fillStyle(0x000000, 0.2).fillEllipse(x, floor - 1, hw * 2 + 10, 6);
    g.fillStyle(ink, 1).fillRoundedRect(x - hw - 1, roof - 1, hw * 2 + 2, floor - 4 - roof + 2, 12);
    g.fillStyle(0x5a3a8a, 1).fillRoundedRect(x - hw, roof, hw * 2, floor - 5 - roof, 11);
    g.fillStyle(0x9c76d4, 1).fillRoundedRect(x - hw + 4, roof + 2, hw * 2 - 8, 6, 3);
    g.fillStyle(0x3e2866, 1).fillRect(x - hw + 6, floor - 12, hw * 2 - 12, 3);
    const bx0 = f > 0 ? x + hw - 26 : x - hw + 4;
    g.fillStyle(0xc8ccd8, 1).fillRoundedRect(bx0, roof + 10, 22, 9, 3);
    g.fillStyle(0x8c96aa, 1).fillRect(bx0 + 2, roof + 16, 18, 2);
    // Ojo de sensor: rojo; titila al avisar.
    const eyeOn = !b.revving || steady || Math.floor(ticks / 5) % 2 === 0;
    const ex = x + f * (hw - 10);
    g.fillStyle(ink, 1).fillRect(ex - 4, roof + 11, 8, 6);
    g.fillStyle(eyeOn ? (b.revving ? 0xffe066 : 0xff4a5a) : 0x6a2030, 1).fillRect(ex - 3, roof + 12, 6, 4);
    // Ruedas (giran con el cepillo).
    for (const wx of [x - hw + 16, x + hw - 16]) {
      g.fillStyle(ink, 1).fillCircle(wx, floor - 6, 7);
      g.fillStyle(0x3a3440, 1).fillCircle(wx, floor - 6, 6);
      const a = b.brush * f;
      g.lineStyle(1, 0x8c96aa, 1).lineBetween(wx - Math.cos(a) * 4, floor - 6 - Math.sin(a) * 4, wx + Math.cos(a) * 4, floor - 6 + Math.sin(a) * 4);
    }
    // Cepillo lateral adelante.
    const brx = Math.round(b.brushX) + shake;
    g.fillStyle(ink, 1).fillCircle(brx, floor - 5, 4);
    for (let k = 0; k < 3; k++) {
      const a = b.brush * 2 + (k * Math.PI * 2) / 3;
      g.lineStyle(2, 0xe8d8a8, 1).lineBetween(brx, floor - 5, brx + Math.cos(a) * 9, floor - 5 + Math.sin(a) * 3);
    }
    g.fillStyle(0xffd23f, 1).fillCircle(brx, floor - 5, 2);
    // Succión: rayitas que entran al cepillo.
    if (b.sucking) {
      for (let k = 0; k < 7; k++) {
        const d = ((ticks * 4 + k * 37) % 180) + 10;
        const lx = brx + f * d;
        const ly = floor - 4 - ((k * 23) % 60) * (d / 180);
        g.fillStyle(0xfff4e2, steady ? 0.5 : 0.8).fillRect(Math.round(lx), Math.round(ly), 6, 1);
      }
    }
    // Embistiendo: polvo atrás.
    if (b.engaged && b.mode === 'charge') {
      for (let k = 0; k < 4; k++) g.fillStyle(0xd8d0c8, 0.6).fillCircle(x - f * (hw + 6 + k * 9), floor - 4 - (k % 2) * 3, 4 - k * 0.7);
    }
    // Trabada: chispas en la rueda.
    if (b.engaged && b.mode === 'jam' && (steady || ticks % 4 < 2)) {
      const wx = Math.round(b.wheelX);
      g.fillStyle(0xffe066, 1).fillRect(wx - 6, floor - 12, 2, 2).fillRect(wx + 5, floor - 10, 2, 2).fillRect(wx, floor - 15, 2, 2);
    }
    // La Aspiradora en la cúpula; mareada: estrellitas.
    if (b.phase !== 'gone') this.pilotPose(b, b.revving, ticks, b.pilotX + shake, b.pilotY, f > 0);
    const dx = Math.round(b.pilotX) + shake;
    if (b.lid < 0.5 && b.phase !== 'escape') {
      g.fillStyle(0xd8f0ff, 0.45).fillEllipse(dx, roof - 8, 26, 22);
      g.fillStyle(0xffffff, 0.8).fillRect(dx - 7, roof - 15, 3, 5);
    } else g.fillStyle(0xd8f0ff, 0.6).fillEllipse(dx - f * 18, roof - 4, 10, 18);
    if (b.engaged && (b.mode === 'stun' || b.mode === 'jam')) {
      for (let k = 0; k < 3; k++) {
        const a = ticks / 8 + (k * Math.PI * 2) / 3;
        const sx = dx + Math.cos(a) * 14;
        const sy = b.pilotY - 16 + Math.sin(a) * 4;
        g.fillStyle(0xffe066, 1).fillRect(Math.round(sx) - 1, Math.round(sy), 3, 1).fillRect(Math.round(sx), Math.round(sy) - 1, 1, 3);
      }
    }
    while (this.dust.length < b.balls.length) this.dust.push(this.scene.add.image(0, 0, this.key, 'dust').setDepth(DEPTH.harpoon));
    b.balls.forEach((d, i) => this.dust[i]?.setVisible(true).setPosition(Math.round(d.x), floor - FINAL.ballHalfSize).setAngle((d.spin * 8) % 360));
  }

  /** El Jefe de la banda corre a trabar la rueda y se va. */
  private renderHelper(b: GiantVacuum, ticks: number): void {
    const h = b.helper;
    if (h.state === 'off' || b.phase === 'gone') return;
    const frame = h.state === 'jam' ? 'jefe_idle' : `jefe_run${Math.floor(ticks / 4) % 4}`;
    this.jefe.setVisible(true).setFrame(frame).setScale(1).setAngle(0).setPosition(Math.round(h.x), b.arena.floor - this.feet(this.bossFeet, frame)).setFlipX(h.dir > 0).setDepth(DEPTH.pilot + 0.1);
  }

  /** La banda: parados en la plaza, volando al cabezal y escapando de la bolsa rota. */
  private renderBand(b: PlazaVacuum, ticks: number): void {
    const floor = b.arena.floor;
    const enemies = enemiesSheet().key;
    b.band.forEach((c, i) => {
      if (!this.band[i]) this.band.push(this.scene.add.image(0, 0, this.key, 'jefe_idle').setDepth(DEPTH.pilot - 0.1));
      const img = this.band[i];
      if (!img || c.state === 'inside' || b.phase === 'gone' || (c.state === 'free' && (c.x < b.arena.x0 - 40 || c.x > b.arena.x1 + 40))) return;
      const frame = this.bandFrame(c, ticks);
      const isJefe = c.look === 'jefe';
      const base = floor - this.feet(isJefe ? this.bossFeet : this.enemyFeet, frame);
      let x = c.x;
      let y = base;
      let scale = 1;
      let angle = 0;
      if (c.sucked > 0) {
        const s = c.sucked * c.sucked;
        x = c.x + (b.nozzleX - c.x) * s;
        y = base - Math.sin(c.sucked * Math.PI) * 22 + (b.nozzleY - base) * s;
        scale = 1 - 0.7 * c.sucked;
        angle = c.sucked * 540;
      }
      img
        .setTexture(isJefe ? this.key : enemies, frame)
        .setVisible(true)
        .setPosition(Math.round(x), Math.round(y))
        .setScale(scale)
        .setAngle(angle)
        .setFlipX(c.state === 'free' ? c.dir > 0 : true);
    });
  }

  private bandFrame(c: BandCat, ticks: number): string {
    const run = c.state === 'free' || c.sucked > 0;
    switch (c.look) {
      case 'jefe':
        return run ? `jefe_run${Math.floor(ticks / 4) % 4}` : 'jefe_idle';
      case 'chubby':
        return run ? `chubby_run${Math.floor(ticks / 3) % 3}` : 'chubby_sit';
      case 'skinny':
        return run ? `skinny_run${Math.floor(ticks / 3) % 3}` : 'skinny_walk0';
      case 'thrower':
        return run ? (Math.floor(ticks / 6) % 2 ? 'thrower_wind' : 'thrower_throw') : 'thrower_sit';
    }
  }

  /** El tanque de agua sobre sus patas (siempre), El Jefe y las tejas. */
  private renderGang(b: GangBoss, ticks: number): void {
    const g = this.tankLegs;
    g.clear();
    const floor = b.arena.floor;
    const top = b.tankTop;
    const tx = Math.round(b.tankX);
    const legTop = top + TANK_DRUM;
    const hw = GANG.tankHalfWidth - 4;
    // Patas, travesaños en cruz y la escalera por delante.
    for (const lx of [tx - hw, tx + hw - 4]) {
      g.fillStyle(TANK_OUTLINE, 1).fillRect(lx - 1, legTop, 6, floor - legTop);
      g.fillStyle(TANK_POST, 1).fillRect(lx, legTop, 4, floor - legTop);
      g.fillStyle(TANK_POST_LIGHT, 1).fillRect(lx, legTop, 1, floor - legTop);
    }
    g.lineStyle(2, TANK_POST, 1);
    for (let y = legTop + 6; y + 20 <= floor; y += 22) {
      g.lineBetween(tx - hw + 2, y, tx + hw - 2, y + 20);
      g.lineBetween(tx + hw - 2, y, tx - hw + 2, y + 20);
    }
    g.fillStyle(TANK_OUTLINE, 1).fillRect(tx - 7, top + 4, 2, floor - top - 4).fillRect(tx + 5, top + 4, 2, floor - top - 4);
    for (let y = top + 8; y < floor; y += 6) g.fillStyle(TANK_POST_LIGHT, 1).fillRect(tx - 6, y, 12, 1);
    this.tank.setVisible(true).setPosition(tx, top + (BOSS_FRAME_H / 2 - TANK_LID));
    // El Jefe.
    const show = b.visible;
    this.jefe.setVisible(show);
    if (show) {
      const blink = b.invulnerable > 0 && !reduceFlashes() && Math.floor(ticks / BLINK) % 2 === 0;
      const pose = this.jefePose(b, ticks);
      this.jefe
        .setFrame(pose)
        .setPosition(Math.round(b.x), Math.round(b.y + GANG.halfHeight + 1 - this.feet(this.bossFeet, pose)))
        .setFlipX(b.facing > 0)
        .setAlpha(blink ? STEADY_ALPHA : 1);
    }
    while (this.tejas.length < b.tiles.length) this.tejas.push(this.scene.add.image(0, 0, this.key, 'teja').setDepth(DEPTH.harpoon));
    this.tejas.forEach((t, i) => {
      const tile = b.tiles[i];
      t.setVisible(tile !== undefined);
      if (tile) t.setPosition(Math.round(tile.x), Math.round(tile.y - Math.abs(Math.sin(ticks / 4)) * 3));
    });
  }

  private jefePose(b: GangBoss, ticks: number): string {
    if (b.phase === 'defeated') return 'jefe_hurt';
    if (b.phase === 'escape' || b.mode === 'return') return `jefe_run${Math.floor(ticks / 4) % 4}`;
    if (b.phase !== 'fight') return b.mode === 'climb' ? 'jefe_jump' : 'jefe_sit';
    switch (b.mode) {
      case 'perch':
        return Math.floor(ticks / 40) % 3 === 0 ? 'jefe_taunt' : 'jefe_sit';
      case 'crouch':
      case 'reland':
        return 'jefe_crouch';
      case 'leap':
        return b.vy < 0 ? 'jefe_jump' : 'jefe_pounce';
      case 'dizzy':
        return `jefe_dizzy${Math.floor(ticks / 8) % 2}`;
      case 'recover':
        return 'jefe_hurt';
      case 'climb':
        return 'jefe_jump';
    }
    return 'jefe_idle';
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
