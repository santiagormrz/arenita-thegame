import type { Dir } from '../physics/collision/types';
import type { PlayerBody } from '../physics/player/PlayerBody';
import { launchPlayer } from '../physics/player/playerPhysics';
import { standingOn, type Box } from './geometry';
import { OBJ } from './objectConstants';
import type { Solid } from './ObjectCollisionMap';

/**
 * Toldo de negocio: se atraviesa desde abajo y es elástico, como una cama elástica: quien cae
 * encima rebota hacia arriba (no se puede quedar parada). (x, y): borde izquierdo y arriba.
 */
export class Awning implements Solid {
  readonly bounds: Box;
  anim = 0;

  constructor(
    readonly x: number,
    readonly y: number,
    readonly width: number,
  ) {
    this.bounds = { x0: x, y0: y, x1: x + width, y1: y + OBJ.awning.thickness };
  }

  solidAt(_x: number, _y: number, dir: Dir): boolean {
    return dir === 'down';
  }

  /** Después del paso físico: si quedó parada encima, la tira para arriba. */
  interact(p: PlayerBody): boolean {
    if (!standingOn(p, this.x, this.x + this.width, this.y)) return false;
    launchPlayer(p, p.gsp, -OBJ.awning.power);
    this.anim = OBJ.awning.animFrames;
    return true;
  }

  step(): void {
    if (this.anim > 0) this.anim--;
  }
}
