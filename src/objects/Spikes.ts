import type { Dir } from '../physics/collision/types';
import type { PlayerBody } from '../physics/player/PlayerBody';
import { standingOn, type Box } from './geometry';
import { OBJ } from './objectConstants';
import type { Solid } from './ObjectCollisionMap';

/** Pinches hacia arriba: sólidos; pararse encima lastima (a Arenita). */
export class Spikes implements Solid {
  readonly bounds: Box;

  constructor(
    readonly x: number,
    readonly y: number,
    readonly width: number,
  ) {
    this.bounds = { x0: x, y0: y - OBJ.spikes.height, x1: x + width, y1: y };
  }

  solidAt(_x: number, _y: number, _dir: Dir): boolean {
    return true;
  }

  hurts(p: PlayerBody): boolean {
    return standingOn(p, this.bounds.x0, this.bounds.x1, this.bounds.y0);
  }
}
