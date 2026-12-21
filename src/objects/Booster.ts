import type { PlayerBody } from '../physics/player/PlayerBody';
import { pushPlayer } from '../physics/player/playerPhysics';
import { overlaps, touchBox, type Box } from './geometry';
import { OBJ } from './objectConstants';

/** Acelerador en el piso: quien pase por encima sale disparada hacia `dir`. */
export class Booster {
  readonly bounds: Box;

  constructor(
    readonly x: number,
    readonly y: number,
    readonly dir: 1 | -1,
  ) {
    const b = OBJ.booster;
    this.bounds = { x0: x - b.halfWidth, y0: y - b.height, x1: x + b.halfWidth, y1: y + 2 };
  }

  interact(p: PlayerBody): boolean {
    if (!p.grounded || p.dead || !overlaps(touchBox(p), this.bounds)) return false;
    if (p.gsp * this.dir >= OBJ.booster.speed) return false;
    pushPlayer(p, this.dir * OBJ.booster.speed, 0);
    return true;
  }
}
