import type { Dir } from '../physics/collision/types';
import type { PlayerBody } from '../physics/player/PlayerBody';
import { standingOn, type Box } from './geometry';
import { OBJ } from './objectConstants';
import type { Solid } from './ObjectCollisionMap';

const S = OBJ.slipper;

/**
 * Pantufla gigante (Zona Casa): se pisa arriba (atravesable desde abajo y de costado). Quieta, o
 * "camina" entre `x0` y `x1`: descansa, se levanta, da un paso en el aire y apoya; en la punta
 * del recorrido da la vuelta. Lleva a quien esté parada encima.
 */
export class Slipper implements Solid {
  bounds: Box;
  /** Borde izquierdo de la pantufla. */
  x: number;
  /** Cuánto está levantada del piso (px). */
  lift = 0;
  dir: 1 | -1;
  state: 'rest' | 'step' = 'rest';
  t = 0;
  private stepFrom = 0;
  private stepTo = 0;
  dx = 0;
  dy = 0;

  constructor(
    readonly x0: number,
    readonly x1: number,
    readonly floor: number,
    dir: 1 | -1,
    offset = 0,
  ) {
    this.dir = dir;
    this.x = dir > 0 ? x0 : Math.max(x0, x1 - S.length);
    this.t = -offset;
    this.bounds = this.box();
  }

  get walking(): boolean {
    return this.x1 - this.x0 > S.length;
  }

  /** Alto del borde de arriba (lo que se pisa). */
  get top(): number {
    return this.floor - S.height - this.lift;
  }

  private box(): Box {
    const y0 = Math.round(this.top);
    return { x0: Math.round(this.x), y0, x1: Math.round(this.x) + S.length, y1: y0 + S.thickness };
  }

  solidAt(_x: number, _y: number, dir: Dir): boolean {
    return dir === 'down';
  }

  step(riders: readonly PlayerBody[]): void {
    const before = this.bounds;
    const carried = riders.filter((p) => standingOn(p, before.x0, before.x1, before.y0));
    if (this.walking) this.advance();
    this.bounds = this.box();
    this.dx = this.bounds.x0 - before.x0;
    this.dy = this.bounds.y0 - before.y0;
    for (const p of carried) {
      p.x += this.dx;
      p.y += this.dy;
    }
  }

  private advance(): void {
    this.t++;
    if (this.state === 'rest') {
      if (this.t >= S.restFrames) {
        // Si el paso se pasaría de la punta, da la vuelta.
        const room = this.dir > 0 ? this.x1 - S.length - this.x : this.x - this.x0;
        if (room < 1) {
          this.dir = this.dir > 0 ? -1 : 1;
          this.t = S.restFrames - S.turnFrames;
          return;
        }
        this.state = 'step';
        this.t = 0;
        this.stepFrom = this.x;
        this.stepTo = this.x + this.dir * Math.min(S.stepLength, room);
      }
      return;
    }
    const k = Math.min(1, this.t / S.stepFrames);
    // Avanza con arranque y frenada suaves; sube y baja en arco.
    const ease = (1 - Math.cos(Math.PI * k)) / 2;
    this.x = this.stepFrom + (this.stepTo - this.stepFrom) * ease;
    this.lift = Math.sin(Math.PI * k) * S.lift;
    if (k >= 1) {
      this.x = this.stepTo;
      this.lift = 0;
      this.state = 'rest';
      this.t = 0;
    }
  }

  /** Apoyó en este paso (para el sonido). */
  get landed(): boolean {
    return this.walking && this.state === 'rest' && this.t === 0;
  }
}
