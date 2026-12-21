import type { Dir } from '../physics/collision/types';
import type { PlayerBody, StepEvents } from '../physics/player/PlayerBody';
import { launchPlayer, pushPlayer } from '../physics/player/playerPhysics';
import { PHYS } from '../physics/constants';
import { standingOn, type Box } from './geometry';
import { OBJ } from './objectConstants';
import type { Solid } from './ObjectCollisionMap';

/** Resorte: hacia arriba lanza a quien se pare encima; lateral empuja a quien lo toque de frente. */
export class Spring implements Solid {
  readonly bounds: Box;
  readonly power: number;
  /** Frames que le quedan comprimido (visual). */
  anim = 0;

  constructor(
    readonly x: number,
    readonly y: number,
    readonly dir: 'up' | 'left' | 'right',
    strength: 'yellow' | 'red',
  ) {
    const s = OBJ.spring;
    this.power = strength === 'red' ? s.red : s.yellow;
    this.bounds =
      dir === 'up'
        ? { x0: x - s.long, y0: y - 2 * s.short, x1: x + s.long, y1: y }
        : { x0: x - s.short, y0: y - 2 * s.long, x1: x + s.short, y1: y };
  }

  solidAt(_x: number, _y: number, _dir: Dir): boolean {
    return true;
  }

  /** Revisa el contacto después del paso físico. Devuelve si lanzó. */
  interact(p: PlayerBody, ev: StepEvents): boolean {
    if (p.dead) return false;
    const b = this.bounds;
    if (this.dir === 'up') {
      if (!standingOn(p, b.x0, b.x1, b.y0)) return false;
      launchPlayer(p, p.xsp, -this.power);
      this.anim = OBJ.spring.animFrames;
      return true;
    }
    const face = this.dir === 'right' ? 1 : -1;
    const faceX = face > 0 ? b.x1 : b.x0;
    const gap = (p.x - faceX) * face;
    const levelOk = p.y + p.heightRadius > b.y0 && p.y - p.heightRadius < b.y1;
    if (!levelOk || gap < 0 || gap > PHYS.pushRadius + 1) return false;
    const pressing = ev.hitWall || p.pushing || (p.grounded ? p.gsp : p.xsp) * face < 0;
    if (!pressing) return false;
    if (p.grounded) pushPlayer(p, face * this.power, OBJ.spring.sideLockFrames);
    else {
      p.xsp = face * this.power;
      p.facing = face;
    }
    this.anim = OBJ.spring.animFrames;
    return true;
  }

  step(): void {
    if (this.anim > 0) this.anim--;
  }
}
