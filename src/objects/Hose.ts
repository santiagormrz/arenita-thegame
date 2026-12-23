import type { PlayerBody } from '../physics/player/PlayerBody';
import { launchPlayer } from '../physics/player/playerPhysics';
import { overlaps, touchBox, type Box } from './geometry';
import { OBJ } from './objectConstants';

export type HoseState = 'idle' | 'warn' | 'spray';

/**
 * Manguera tirada en el jardín, con la punta para arriba: cada tanto gotea (aviso) y larga un
 * chorro que tira para arriba a quien esté encima. (x, floor): la punta; `height`: alto del chorro.
 */
export class Hose {
  state: HoseState = 'idle';
  timer: number;
  t = 0;

  constructor(
    readonly x: number,
    readonly floor: number,
    readonly height: number,
    readonly offset = 0,
  ) {
    this.timer = OBJ.hose.idle + offset;
  }

  column(): Box {
    return { x0: this.x - OBJ.hose.halfWidth, y0: this.floor - this.height, x1: this.x + OBJ.hose.halfWidth, y1: this.floor };
  }

  /** Devuelve 'spray' cuando arranca el chorro. */
  step(): 'spray' | null {
    this.t++;
    if (--this.timer > 0) return null;
    const k = OBJ.hose;
    if (this.state === 'idle') {
      this.state = 'warn';
      this.timer = k.warn;
      return null;
    }
    if (this.state === 'warn') {
      this.state = 'spray';
      this.timer = k.spray;
      return 'spray';
    }
    this.state = 'idle';
    this.timer = k.idle;
    return null;
  }

  interact(p: PlayerBody): boolean {
    if (this.state !== 'spray' || p.dead || p.hanging || !overlaps(touchBox(p), this.column())) return false;
    const lift = OBJ.hose.lift;
    if (p.ysp <= -lift) return false;
    launchPlayer(p, p.grounded ? p.gsp : p.xsp, -lift);
    return true;
  }

  reset(): void {
    this.state = 'idle';
    this.timer = OBJ.hose.idle + this.offset;
    this.t = 0;
  }
}
