import type { PlayerBody } from '../physics/player/PlayerBody';
import { OBJ } from './objectConstants';

/** Arenero de la plaza: en el piso adentro se camina despacio (hunde las patas). */
export class Sandpit {
  private readonly inside = new WeakSet<PlayerBody>();

  constructor(
    readonly x0: number,
    readonly x1: number,
    readonly floor: number,
  ) {}

  /** Devuelve 'enter' al entrar (para la polvareda). */
  interact(p: PlayerBody): 'enter' | null {
    const feet = p.y + p.heightRadius;
    const now = p.grounded && !p.dead && p.x >= this.x0 && p.x < this.x1 && Math.abs(feet - this.floor) < 4;
    const was = this.inside.has(p);
    if (!now) {
      this.inside.delete(p);
      return null;
    }
    const k = OBJ.sandpit;
    if (Math.abs(p.gsp) > k.maxSpeed) p.gsp = Math.sign(p.gsp) * Math.max(k.maxSpeed, Math.abs(p.gsp) * k.drag);
    if (was) return null;
    this.inside.add(p);
    return 'enter';
  }
}
