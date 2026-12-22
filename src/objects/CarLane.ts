import { overlaps, type Box } from './geometry';
import { OBJ } from './objectConstants';

export type CarState = 'wait' | 'warn' | 'drive';

/**
 * Carril de autos: cada tanto se prenden las luces y suena la bocina en la punta de donde sale
 * (aviso) y un auto cruza el carril a toda velocidad. Tocarlo lastima; hay que saltarlo.
 * (x0, x1): el carril; `floor`: el piso; `dir`: hacia dónde van los autos.
 */
export class CarLane {
  state: CarState = 'wait';
  timer: number;
  /** Centro del auto (mientras cruza). */
  carX = 0;
  /** Frames vividos (ruedas, luces). */
  t = 0;

  constructor(
    readonly x0: number,
    readonly x1: number,
    readonly floor: number,
    readonly dir: 1 | -1,
    /** Desfase del primer auto (frames), para que dos carriles no vayan juntos. */
    readonly offset = 0,
  ) {
    this.timer = OBJ.car.period - OBJ.car.warn + offset;
  }

  /** De dónde sale el auto (para dibujar las luces del aviso). */
  get entryX(): number {
    return this.dir > 0 ? this.x0 : this.x1;
  }

  /** La caja del auto, si está cruzando. */
  carBox(): Box | null {
    if (this.state !== 'drive') return null;
    const c = OBJ.car;
    return { x0: this.carX - c.halfWidth, y0: this.floor - c.height, x1: this.carX + c.halfWidth, y1: this.floor };
  }

  hurts(touch: Box): boolean {
    const b = this.carBox();
    return b !== null && overlaps(touch, b);
  }

  /** Devuelve 'horn' cuando empieza el aviso. */
  step(): 'horn' | null {
    const c = OBJ.car;
    this.t++;
    switch (this.state) {
      case 'wait':
        if (--this.timer <= 0) {
          this.state = 'warn';
          this.timer = c.warn;
          return 'horn';
        }
        return null;
      case 'warn':
        if (--this.timer <= 0) {
          this.state = 'drive';
          this.carX = this.entryX - this.dir * c.halfWidth;
        }
        return null;
      case 'drive':
        this.carX += this.dir * c.speed;
        if ((this.dir > 0 && this.carX - c.halfWidth > this.x1) || (this.dir < 0 && this.carX + c.halfWidth < this.x0)) {
          this.state = 'wait';
          this.timer = c.period - c.warn;
        }
        return null;
    }
  }

  reset(): void {
    this.state = 'wait';
    this.timer = OBJ.car.period - OBJ.car.warn + this.offset;
    this.t = 0;
  }
}
