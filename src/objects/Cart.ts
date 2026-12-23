import type { Dir } from '../physics/collision/types';
import type { PlayerBody } from '../physics/player/PlayerBody';
import { standingOn, type Box } from './geometry';
import { OBJ } from './objectConstants';
import type { Solid } from './ObjectCollisionMap';

/**
 * Carrito de súper abandonado que rueda solo por la vereda, de una punta a la otra, y para un
 * rato en cada punta. Su canasta es una plataforma (se atraviesa desde abajo) que lleva a quien
 * esté encima. (x0, x1): el tramo que recorre el centro; `floor`: el piso.
 */
export class Cart implements Solid {
  x: number;
  dir: 1 | -1 = 1;
  bounds: Box;
  dx = 0;
  private pause = 0;
  /** Lo que giraron las ruedas (dibujo). */
  spin = 0;

  constructor(
    readonly x0: number,
    readonly x1: number,
    readonly floor: number,
  ) {
    this.x = x0;
    this.bounds = this.boxAt(x0);
  }

  get top(): number {
    return this.floor - OBJ.cart.height;
  }

  private boxAt(x: number): Box {
    const c = OBJ.cart;
    return { x0: Math.round(x - c.halfWidth), y0: this.top, x1: Math.round(x + c.halfWidth), y1: this.top + 4 };
  }

  solidAt(_x: number, _y: number, dir: Dir): boolean {
    return dir === 'down';
  }

  /** Avanza y arrastra a quien esté encima (antes de los pasos físicos). */
  step(riders: readonly PlayerBody[]): void {
    const c = OBJ.cart;
    const before = this.bounds;
    const carried = riders.filter((p) => standingOn(p, before.x0, before.x1, before.y0));
    if (this.pause > 0) this.pause--;
    else {
      this.x += this.dir * c.speed;
      this.spin += c.speed;
      const end = this.dir > 0 ? this.x1 : this.x0;
      if ((this.x - end) * this.dir >= 0) {
        this.x = end;
        this.dir = this.dir > 0 ? -1 : 1;
        this.pause = c.pause;
      }
    }
    this.bounds = this.boxAt(this.x);
    this.dx = this.bounds.x0 - before.x0;
    for (const p of carried) p.x += this.dx;
  }
}
