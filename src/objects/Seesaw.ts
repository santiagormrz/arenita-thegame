import type { PlayerBody } from '../physics/player/PlayerBody';
import { launchPlayer } from '../physics/player/playerPhysics';
import { box, overlaps, touchBox, type Box } from './geometry';
import { OBJ } from './objectConstants';

/**
 * Subibaja de la plaza: una tabla con una punta en el piso y la otra arriba. Cayendo sobre la
 * punta alta, la tabla da vuelta y la tira bien alto (más cuanto más fuerte cae). (x, floor):
 * el eje y el piso.
 */
export class Seesaw {
  /** De qué lado está la punta que toca el piso (−1 izquierda, 1 derecha). */
  down: 1 | -1;
  anim = 0;

  constructor(
    readonly x: number,
    readonly floor: number,
    down: 1 | -1 = -1,
  ) {
    this.down = down;
  }

  /** Centro de la punta alta. */
  get highX(): number {
    return this.x - this.down * OBJ.seesaw.halfLength;
  }

  highBox(): Box {
    const s = OBJ.seesaw;
    return box(this.highX, this.floor - s.rise, s.endHalfWidth, s.endHalfHeight);
  }

  interact(p: PlayerBody): boolean {
    if (p.dead || p.grounded || p.ysp <= 0 || p.hanging) return false;
    if (!overlaps(touchBox(p), this.highBox())) return false;
    const s = OBJ.seesaw;
    this.down = this.down > 0 ? -1 : 1;
    this.anim = s.animFrames;
    launchPlayer(p, p.xsp, -Math.min(s.maxLaunch, Math.max(s.minLaunch, p.ysp * s.launchFactor)));
    return true;
  }

  step(): void {
    if (this.anim > 0) this.anim--;
  }
}
