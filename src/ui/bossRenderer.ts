import type Phaser from 'phaser';
import { reduceFlashes, STEADY_ALPHA } from './flashes';
import { bossSheet } from '../art/sprites/boss';
import type { HarpoonBoat } from '../entities/bosses/HarpoonBoat';

/** El jefe va con los personajes; el agua (más adelante) tapa la parte hundida del casco. */
const DEPTH = { boat: 1.4, pilot: 1.6, harpoon: 2.5 } as const;
const ROPE_COLOR = 0xe8dcc0;
const ROPE_SHADE = 0x8a7a64;
/** Titileo al recibir un golpe y del aviso antes de disparar (frames). */
const BLINK = 3;
const AIM_BLINK = 6;

/** Dibuja a La Aspiradora en su lancha: casco, piloto, arpón y la soga. */
export class BossRenderer {
  private readonly key = bossSheet().key;
  private readonly boat: Phaser.GameObjects.Image;
  private readonly pilot: Phaser.GameObjects.Image;
  private readonly harpoon: Phaser.GameObjects.Image;
  private readonly rope: Phaser.GameObjects.Graphics;

  constructor(scene: Phaser.Scene) {
    this.boat = scene.add.image(0, 0, this.key, 'boat').setDepth(DEPTH.boat).setVisible(false);
    this.pilot = scene.add.image(0, 0, this.key, 'pilot').setDepth(DEPTH.pilot).setVisible(false);
    this.harpoon = scene.add.image(0, 0, this.key, 'harpoon').setDepth(DEPTH.harpoon).setVisible(false);
    this.rope = scene.add.graphics().setDepth(DEPTH.harpoon - 0.1);
  }

  render(b: HarpoonBoat | null, ticks: number): void {
    this.rope.clear();
    const visible = b?.visible ?? false;
    for (const o of [this.boat, this.pilot, this.harpoon]) o.setVisible(visible);
    if (!b || !visible) return;
    const flip = b.facing > 0;
    this.boat.setPosition(Math.round(b.x), Math.round(b.deckY)).setFlipX(flip);

    let frame = 'pilot';
    if (b.phase === 'escape') frame = `pilotFly${Math.floor(ticks / 3) % 2}`;
    else if (b.phase === 'defeated' || (b.invulnerable > 0 && b.engaged)) frame = 'pilotHurt';
    else if (b.aiming && Math.floor(ticks / AIM_BLINK) % 2 === 0) frame = 'pilotAim';
    const hit = b.engaged && b.invulnerable > 0;
    const steady = reduceFlashes();
    const blink = hit && !steady && Math.floor(ticks / BLINK) % 2 === 0;
    // Al explotar, tiembla.
    const shake = b.phase === 'defeated' ? (ticks % 4 < 2 ? 1 : -1) : 0;
    this.pilot
      .setFrame(frame)
      .setPosition(Math.round(b.pilotX) + shake, Math.round(b.pilotY))
      .setFlipX(flip)
      .setVisible(!blink)
      .setAlpha(hit && steady ? STEADY_ALPHA : 1);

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
