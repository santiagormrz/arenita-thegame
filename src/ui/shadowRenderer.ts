import type Phaser from 'phaser';
import { contactShadow, groundBelow, tooSteep } from '../game/fx/contactShadow';
import type { Enemy } from '../entities/enemies/types';
import type { PlayerBody } from '../physics/player/PlayerBody';

/** Sobre el suelo (-2) y la oclusión, debajo de objetos, enemigos y personajes. */
export const SHADOW_DEPTH = -1.5;
const SHADOW_COLOR = 0x120a20;

type Solid = (x: number, y: number) => boolean;
interface View {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Dibuja las sombras de contacto de los personajes y los enemigos en un solo `Graphics`. */
export class ShadowRenderer {
  private readonly gfx: Phaser.GameObjects.Graphics;

  constructor(
    scene: Phaser.Scene,
    private readonly solid: Solid,
  ) {
    this.gfx = scene.add.graphics().setDepth(SHADOW_DEPTH);
  }

  render(bodies: readonly (PlayerBody | null)[], enemies: readonly Enemy[], view: View): void {
    this.gfx.clear();
    for (const b of bodies) {
      if (!b || b.dead || b.hanging || b.underwater) continue;
      if (b.grounded && tooSteep(b.angle)) continue;
      this.cast(b.x, b.y + b.heightRadius - 2, b.widthRadius + 2, view);
    }
    for (const e of enemies) {
      if (!e.present || (e.angle !== undefined && tooSteep(-e.angle))) continue;
      const box = e.hitbox();
      this.cast(e.x, box.y1 - 2, (box.x1 - box.x0) / 2, view);
    }
  }

  private cast(x: number, feet: number, halfWidth: number, view: View): void {
    if (x < view.x - 32 || x > view.x + view.width + 32 || feet < view.y - 80 || feet > view.y + view.height + 16) return;
    const ground = groundBelow(this.solid, Math.round(x), Math.round(feet));
    if (ground === null) return;
    const shape = contactShadow(ground - feet - 2, halfWidth);
    if (!shape) return;
    // Media elipse por encima del borde del piso: la de abajo quedaría dentro del suelo.
    this.gfx.fillStyle(SHADOW_COLOR, shape.alpha).fillEllipse(Math.round(x), ground, shape.rx * 2, shape.ry * 2);
  }
}
