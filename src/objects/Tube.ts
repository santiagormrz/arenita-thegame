import type { PlayerBody } from '../physics/player/PlayerBody';
import { rollPlayer } from '../physics/player/playerPhysics';
import { contains, type Box } from './geometry';
import { OBJ } from './objectConstants';

/** Tubo a toda velocidad: quien entra rueda hecho bolita hacia `dir` hasta salir. */
export class Tube {
  readonly bounds: Box;

  constructor(
    readonly x: number,
    readonly y: number,
    readonly width: number,
    readonly height: number,
    readonly dir: 1 | -1,
  ) {
    this.bounds = { x0: x, y0: y, x1: x + width, y1: y + height };
  }

  /** Devuelve true si la acaba de meter en el tubo (para el sonido). */
  interact(p: PlayerBody): boolean {
    if (p.dead || !p.grounded || !contains(this.bounds, p.x, p.y)) return false;
    const entered = !p.rolling;
    rollPlayer(p, OBJ.tube.minSpeed, this.dir);
    return entered;
  }
}
