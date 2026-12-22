import type { PlayerBody } from '../physics/player/PlayerBody';
import { overlaps, touchBox, type Box } from './geometry';
import { OBJ } from './objectConstants';

export type LeakState = 'drip' | 'gush';

/**
 * Filtración del río en el techo del túnel: gotea un rato (aviso) y después larga un chorro que
 * llega al piso. El chorro no lastima, pero frena en el piso y aplasta hacia abajo en el aire.
 * (x, top): la grieta del techo; `floor`: donde pega el chorro.
 */
export class Leak {
  state: LeakState = 'drip';
  timer: number;
  t = 0;

  constructor(
    readonly x: number,
    readonly top: number,
    readonly floor: number,
    readonly offset = 0,
  ) {
    this.timer = OBJ.leak.drip + offset;
  }

  column(): Box {
    return { x0: this.x - OBJ.leak.halfWidth, y0: this.top, x1: this.x + OBJ.leak.halfWidth, y1: this.floor };
  }

  /** Devuelve 'gush' cuando arranca el chorro. */
  step(): 'gush' | null {
    this.t++;
    if (--this.timer > 0) return null;
    if (this.state === 'drip') {
      this.state = 'gush';
      this.timer = OBJ.leak.gush;
      return 'gush';
    }
    this.state = 'drip';
    this.timer = OBJ.leak.drip;
    return null;
  }

  /** Empuja a quien esté en el chorro. Devuelve si está adentro. */
  interact(p: PlayerBody): boolean {
    if (this.state !== 'gush' || p.dead || !overlaps(touchBox(p), this.column())) return false;
    const k = OBJ.leak;
    if (p.grounded) p.gsp *= k.drag;
    else {
      p.xsp *= k.airDrag;
      if (p.ysp < 0) p.ysp += k.push * 2;
      else p.ysp += k.push;
    }
    return true;
  }

  reset(): void {
    this.state = 'drip';
    this.timer = OBJ.leak.drip + this.offset;
    this.t = 0;
  }
}
