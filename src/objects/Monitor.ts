import type { Dir } from '../physics/collision/types';
import type { PlayerBody } from '../physics/player/PlayerBody';
import { box, overlaps, type Box } from './geometry';
import { OBJ } from './objectConstants';
import type { Solid, SolidQuery } from './ObjectCollisionMap';
import type { MonitorKind } from './specs';

/**
 * Monitor (caja con premio). Sólido para quien no ataca; rodando o saltando se rompe al tocarlo
 * (desde abajo es techo). Alaska lo atraviesa: para ella no existe.
 */
export class Monitor implements Solid {
  broken = false;
  /** Frames desde que se rompió (para el ícono que sube). */
  brokenFor = 0;
  readonly bounds: Box;

  constructor(
    readonly x: number,
    /** Piso sobre el que está apoyado. */
    readonly floorY: number,
    readonly kind: MonitorKind,
  ) {
    const m = OBJ.monitor;
    this.bounds = box(x, floorY - m.halfHeight, m.halfWidth, m.halfHeight);
  }

  solidAt(_x: number, _y: number, dir: Dir, q: SolidQuery): boolean {
    if (this.broken || q.companion) return false;
    return !q.attacking || dir === 'up';
  }

  /** Si Arenita ataca y lo toca, se rompe (y si venía cayendo, rebota). Devuelve si se rompió. */
  tryBreak(p: PlayerBody, touch: Box): boolean {
    if (this.broken || !(p.rolling || p.jumping) || !overlaps(touch, this.bounds)) return false;
    this.broken = true;
    if (!p.grounded && p.ysp > 0) p.ysp = -p.ysp;
    return true;
  }

  step(): void {
    if (this.broken) this.brokenFor++;
  }
}
