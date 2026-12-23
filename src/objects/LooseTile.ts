import type { PlayerBody } from '../physics/player/PlayerBody';
import { standingOn } from './geometry';
import { OBJ } from './objectConstants';

/**
 * Baldosa floja de vereda: se ve igual que las otras, pero al pisarla se hunde, salpica agua
 * sucia y frena a quien la pisó (una vez por pisada). Vuelve a salpicar cuando queda libre.
 * (x, floor): borde izquierdo y piso.
 */
export class LooseTile {
  /** Frames que le quedan a la salpicadura (dibujo); 0 = quieta. */
  splash = 0;
  private free = 0;
  private armed = true;

  constructor(
    readonly x: number,
    readonly floor: number,
  ) {}

  get x1(): number {
    return this.x + OBJ.tile.width;
  }

  /** Revisa a un personaje después de su paso físico. Devuelve si salpicó. */
  interact(p: PlayerBody): boolean {
    if (!standingOn(p, this.x, this.x1, this.floor)) return false;
    this.free = 0;
    if (!this.armed) return false;
    this.armed = false;
    this.splash = OBJ.tile.splash;
    p.gsp *= OBJ.tile.drag;
    return true;
  }

  step(): void {
    if (this.splash > 0) this.splash--;
    if (!this.armed && ++this.free >= OBJ.tile.rearm) this.armed = true;
  }

  reset(): void {
    this.splash = 0;
    this.free = 0;
    this.armed = true;
  }
}
