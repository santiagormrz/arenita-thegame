import type { Dir } from '../physics/collision/types';
import type { PlayerBody } from '../physics/player/PlayerBody';
import { standingOn, type Box } from './geometry';
import { OBJ } from './objectConstants';
import type { Solid } from './ObjectCollisionMap';

/** Camalote: isla de plantas flotando en el río. Atravesable desde abajo; se hunde un poco al pisarlo. */
export class Camalote implements Solid {
  bounds: Box;
  /** Cuánto está hundido (0 = flotando libre). */
  depth = 0;
  private t = 0;

  constructor(
    readonly x: number,
    /** Superficie del agua. */
    readonly waterY: number,
    readonly width: number,
  ) {
    this.bounds = this.boxAt();
  }

  private boxAt(): Box {
    const c = OBJ.camalote;
    const bob = Math.round(c.bob * Math.sin((2 * Math.PI * this.t) / c.bobPeriod));
    const top = this.waterY - 2 + Math.round(this.depth) + bob;
    return { x0: this.x, y0: top, x1: this.x + this.width, y1: top + c.thickness };
  }

  solidAt(_x: number, _y: number, dir: Dir): boolean {
    return dir === 'down';
  }

  /** Antes de los pasos físicos: se hunde si alguien está parado encima, y lo lleva. */
  step(riders: readonly PlayerBody[]): void {
    const c = OBJ.camalote;
    const before = this.bounds;
    const carried = riders.filter((p) => standingOn(p, before.x0, before.x1, before.y0));
    this.t = (this.t + 1) % c.bobPeriod;
    const target = carried.length > 0 ? c.sink : 0;
    this.depth += Math.sign(target - this.depth) * Math.min(c.sinkSpeed, Math.abs(target - this.depth));
    this.bounds = this.boxAt();
    const dy = this.bounds.y0 - before.y0;
    for (const p of carried) p.y += dy;
  }
}
