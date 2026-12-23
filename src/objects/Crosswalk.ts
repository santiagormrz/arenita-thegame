import { overlaps, type Box } from './geometry';
import { OBJ } from './objectConstants';

export type LightState = 'walk' | 'blink' | 'traffic';

/**
 * Senda peatonal con semáforo: en verde se cruza tranquila; titila (aviso) y en rojo pasa una
 * fila de autos por la senda. Tocar un auto lastima. (x0, x1): la senda; `floor`: el piso;
 * `dir`: hacia dónde van los autos; `offset`: desfase del ciclo (frames).
 */
export class Crosswalk {
  state: LightState = 'walk';
  timer: number;
  /** Centros de los autos que están pasando. */
  cars: number[] = [];
  t = 0;
  private spawn = 0;

  constructor(
    readonly x0: number,
    readonly x1: number,
    readonly floor: number,
    readonly dir: 1 | -1,
    readonly offset = 0,
  ) {
    this.timer = OBJ.crosswalk.walk + offset;
  }

  /** Dónde está el semáforo (del lado del que vienen los autos). */
  get lightX(): number {
    return this.dir > 0 ? this.x0 : this.x1;
  }

  carBoxes(): Box[] {
    const c = OBJ.car;
    return this.cars.map((x) => ({ x0: x - c.halfWidth, y0: this.floor - c.height, x1: x + c.halfWidth, y1: this.floor }));
  }

  hurts(touch: Box): number | null {
    for (const b of this.carBoxes()) if (overlaps(touch, b)) return (b.x0 + b.x1) / 2;
    return null;
  }

  /** Devuelve 'red' cuando se pone en rojo (para la bocina). */
  step(): 'red' | null {
    const k = OBJ.crosswalk;
    const half = OBJ.car.halfWidth;
    this.t++;
    // Los autos que ya entraron siguen hasta salir de la senda.
    this.cars = this.cars.map((x) => x + this.dir * k.speed).filter((x) => (this.dir > 0 ? x - half < this.x1 : x + half > this.x0));
    let changed: 'red' | null = null;
    if (--this.timer <= 0) {
      if (this.state === 'walk') {
        this.state = 'blink';
        this.timer = k.blink;
      } else if (this.state === 'blink') {
        this.state = 'traffic';
        this.timer = k.traffic;
        this.spawn = 0;
        changed = 'red';
      } else {
        this.state = 'walk';
        this.timer = k.walk;
      }
    }
    if (this.state === 'traffic' && --this.spawn <= 0) {
      this.cars.push(this.lightX - this.dir * half);
      this.spawn = Math.round(k.gap / k.speed);
    }
    return changed;
  }

  reset(): void {
    this.state = 'walk';
    this.timer = OBJ.crosswalk.walk + this.offset;
    this.cars = [];
    this.t = 0;
    this.spawn = 0;
  }
}
