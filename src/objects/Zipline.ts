import type { PlayerBody } from '../physics/player/PlayerBody';
import { box, overlaps, touchBox, type Box } from './geometry';
import { OBJ } from './objectConstants';

export type ZiplineState = 'idle' | 'riding' | 'return';

/**
 * Cable tendido entre dos techos, con un manillar. Saltando se agarra el manillar: Arenita queda
 * colgada (`PlayerBody.hanging`) y baja por el cable cada vez más rápido. Se suelta saltando o al
 * llegar a la otra punta, con la velocidad que traía. El manillar después vuelve solo al
 * comienzo. (x0, y0): la punta alta; (x1, y1): la baja.
 */
export class Zipline {
  state: ZiplineState = 'idle';
  /** Dónde está el manillar a lo largo del cable (px desde la punta alta). */
  pos = 0;
  speed = 0;
  rider: PlayerBody | null = null;
  private wait = 0;
  readonly length: number;
  /** Vector unitario de la punta alta a la baja. */
  readonly ux: number;
  readonly uy: number;

  constructor(
    readonly x0: number,
    readonly y0: number,
    readonly x1: number,
    readonly y1: number,
  ) {
    this.length = Math.hypot(x1 - x0, y1 - y0);
    this.ux = (x1 - x0) / this.length;
    this.uy = (y1 - y0) / this.length;
  }

  get handleX(): number {
    return this.x0 + this.ux * this.pos;
  }

  get handleY(): number {
    return this.y0 + this.uy * this.pos;
  }

  /** Caja del manillar (donde se agarra), un poco abajo del cable. */
  handleBox(): Box {
    const z = OBJ.zipline;
    return box(this.handleX, this.handleY + z.grabDrop, z.grabHalfWidth, z.grabHalfHeight);
  }

  /** Después del paso físico: si salta contra el manillar libre, se cuelga. */
  interact(p: PlayerBody): boolean {
    if (this.state !== 'idle' || p.dead || p.hurt || p.grounded || p.hanging) return false;
    if (!overlaps(touchBox(p), this.handleBox())) return false;
    this.rider = p;
    this.state = 'riding';
    // Arranca con la velocidad que traía a lo largo del cable (nunca para atrás).
    this.speed = Math.max(OBJ.zipline.startSpeed, p.xsp * this.ux + p.ysp * this.uy);
    p.hanging = true;
    p.jumping = p.rolling = p.sprung = false;
    if (this.ux !== 0) p.facing = this.ux > 0 ? 1 : -1;
    this.place(p);
    return true;
  }

  /** Antes de los pasos físicos: mueve el manillar y lleva a quien va colgada. */
  step(): void {
    const z = OBJ.zipline;
    if (this.state === 'riding') {
      const p = this.rider;
      // Se soltó (saltó, la lastimaron o murió).
      if (!p || !p.hanging) {
        this.release();
        return;
      }
      this.speed = Math.min(z.maxSpeed, this.speed + z.gravity * this.uy + z.accel);
      this.pos = Math.min(this.length, this.pos + this.speed);
      this.place(p);
      if (this.pos >= this.length) {
        // Al final suelta con lo que traía y un saltito.
        p.hanging = false;
        p.ysp = Math.min(p.ysp, 0) - z.endHop;
        this.release();
      }
    } else if (this.state === 'return') {
      if (this.wait > 0) this.wait--;
      else {
        this.pos = Math.max(0, this.pos - z.returnSpeed);
        if (this.pos === 0) this.state = 'idle';
      }
    }
  }

  private place(p: PlayerBody): void {
    p.x = this.handleX;
    p.y = this.handleY + OBJ.zipline.hangDrop + p.heightRadius;
    p.hangGrip = { x: this.handleX, y: this.handleY + OBJ.zipline.gripDrop };
    p.xsp = this.ux * this.speed;
    p.ysp = this.uy * this.speed;
    p.gsp = 0;
  }

  private release(): void {
    this.rider = null;
    this.state = 'return';
    this.speed = 0;
    this.wait = OBJ.zipline.returnDelay;
  }

  reset(): void {
    this.state = 'idle';
    this.pos = 0;
    this.speed = 0;
    this.rider = null;
    this.wait = 0;
  }
}
