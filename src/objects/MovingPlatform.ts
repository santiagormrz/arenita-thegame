import type { Dir } from '../physics/collision/types';
import type { PlayerBody } from '../physics/player/PlayerBody';
import { standingOn, type Box } from './geometry';
import { OBJ } from './objectConstants';
import type { Solid } from './ObjectCollisionMap';

/** Plataforma que va y viene (seno); atravesable desde abajo. Lleva a quien esté parada encima. */
export class MovingPlatform implements Solid {
  bounds: Box;
  private t = 0;
  dx = 0;
  dy = 0;

  constructor(
    readonly baseX: number,
    readonly baseY: number,
    readonly width: number,
    readonly axis: 'x' | 'y',
    readonly amplitude: number,
    readonly period: number,
  ) {
    this.bounds = this.boxAt(0);
  }

  private boxAt(t: number): Box {
    const off = Math.round(this.amplitude * Math.sin((2 * Math.PI * t) / this.period));
    const x = this.baseX + (this.axis === 'x' ? off : 0);
    const y = this.baseY + (this.axis === 'y' ? off : 0);
    return { x0: x, y0: y, x1: x + this.width, y1: y + OBJ.platform.thickness };
  }

  solidAt(_x: number, _y: number, dir: Dir): boolean {
    return dir === 'down';
  }

  /** Avanza y arrastra a las que estaban paradas encima (antes de su paso físico). */
  step(riders: readonly PlayerBody[]): void {
    const before = this.bounds;
    const carried = riders.filter((p) => standingOn(p, before.x0, before.x1, before.y0));
    this.t = (this.t + 1) % this.period;
    this.bounds = this.boxAt(this.t);
    this.dx = this.bounds.x0 - before.x0;
    this.dy = this.bounds.y0 - before.y0;
    for (const p of carried) {
      p.x += this.dx;
      p.y += this.dy;
    }
  }
}
