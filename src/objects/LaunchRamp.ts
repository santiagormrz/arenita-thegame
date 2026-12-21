import type { Dir } from '../physics/collision/types';
import type { PlayerBody } from '../physics/player/PlayerBody';
import { launchPlayer } from '../physics/player/playerPhysics';
import type { Box } from './geometry';
import { OBJ } from './objectConstants';
import type { Solid } from './ObjectCollisionMap';

/** Rampa lanzadora: una cuña sólida; al pasar el borde alto con velocidad, sale disparada. */
export class LaunchRamp implements Solid {
  readonly bounds: Box;
  /** X del borde alto. */
  readonly lipX: number;

  constructor(
    readonly x: number,
    /** Piso. */
    readonly y: number,
    readonly width: number,
    readonly height: number,
    readonly dir: 1 | -1,
  ) {
    this.bounds = dir > 0 ? { x0: x, y0: y - height, x1: x + width, y1: y } : { x0: x - width, y0: y - height, x1: x, y1: y };
    this.lipX = dir > 0 ? this.bounds.x1 : this.bounds.x0;
  }

  /** Altura de la superficie en x (px desde el piso). */
  surfaceY(x: number): number {
    const t = this.dir > 0 ? (x - this.bounds.x0 + 1) / this.width : (this.bounds.x1 - x) / this.width;
    return this.y - Math.round(this.height * Math.min(1, Math.max(0, t)));
  }

  solidAt(x: number, y: number, _dir: Dir): boolean {
    return y >= this.surfaceY(x);
  }

  /** Revisa si cruzó el borde alto corriendo sobre la rampa. */
  interact(p: PlayerBody, prevX: number, wasGrounded: boolean): boolean {
    if (p.dead || !wasGrounded) return false;
    const crossed = this.dir > 0 ? prevX < this.lipX && p.x >= this.lipX - 2 : prevX > this.lipX && p.x <= this.lipX + 2;
    const speed = Math.abs(p.grounded ? p.gsp : p.xsp);
    const onTop = p.y + p.heightRadius >= this.bounds.y0 - 4 && p.y + p.heightRadius <= this.bounds.y0 + 8;
    if (!crossed || !onTop || speed < OBJ.ramp.minSpeed || (p.grounded ? p.gsp : p.xsp) * this.dir <= 0) return false;
    launchPlayer(p, this.dir * Math.max(speed, OBJ.ramp.launchX), -OBJ.ramp.launchY);
    return true;
  }
}
