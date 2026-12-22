import type Phaser from 'phaser';
import { reduceFlashes, STEADY_ALPHA } from './flashes';
import { bossSheet } from '../art/sprites/boss';
import type { BossBase } from '../entities/bosses/Boss';
import { HarpoonBoat } from '../entities/bosses/HarpoonBoat';
import { Mower } from '../entities/bosses/Mower';
import { MOWER_BASE } from '../art/sprites/boss';

/** El jefe va con los personajes; el agua (más adelante) tapa la parte hundida del casco. */
const DEPTH = { boat: 1.4, pilot: 1.6, harpoon: 2.5 } as const;
const ROPE_COLOR = 0xe8dcc0;
const ROPE_SHADE = 0x8a7a64;
/** Titileo al recibir un golpe y del aviso antes de disparar (frames). */
const BLINK = 3;
const AIM_BLINK = 6;

/** Dibuja a La Aspiradora en su máquina: la lancha (casco, arpón, soga) o la cortadora (y sus terrones). */
export class BossRenderer {
  private readonly key = bossSheet().key;
  private readonly boat: Phaser.GameObjects.Image;
  private readonly pilot: Phaser.GameObjects.Image;
  private readonly harpoon: Phaser.GameObjects.Image;
  private readonly rope: Phaser.GameObjects.Graphics;
  private readonly mower: Phaser.GameObjects.Image;
  private readonly clumps: Phaser.GameObjects.Image[] = [];

  constructor(private readonly scene: Phaser.Scene) {
    this.boat = scene.add.image(0, 0, this.key, 'boat').setDepth(DEPTH.boat).setVisible(false);
    this.pilot = scene.add.image(0, 0, this.key, 'pilot').setDepth(DEPTH.pilot).setVisible(false);
    this.harpoon = scene.add.image(0, 0, this.key, 'harpoon').setDepth(DEPTH.harpoon).setVisible(false);
    this.rope = scene.add.graphics().setDepth(DEPTH.harpoon - 0.1);
    this.mower = scene.add.image(0, 0, this.key, 'mower0').setDepth(DEPTH.boat).setVisible(false);
  }

  render(b: BossBase | null, ticks: number): void {
    this.rope.clear();
    if (b instanceof HarpoonBoat) {
      this.mower.setVisible(false);
      this.renderBoat(b, ticks);
    } else {
      for (const o of [this.boat, this.harpoon]) o.setVisible(false);
      this.renderMower(b instanceof Mower ? b : null, ticks);
    }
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
