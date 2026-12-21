import { DIR_VEC, Layer, type CollisionMap } from '../physics/collision/types';
import { box, overlaps, type Box } from './geometry';
import { OBJ } from './objectConstants';

/** Croqueta puesta en el nivel. */
export class Croqueta {
  collected = false;

  constructor(
    readonly x: number,
    readonly y: number,
  ) {}

  get hitbox(): Box {
    return box(this.x, this.y, OBJ.croqueta.radius, OBJ.croqueta.radius);
  }

  /** La junta si la toca; devuelve si la juntó. */
  tryCollect(touch: Box): boolean {
    if (this.collected || !overlaps(touch, this.hitbox)) return false;
    this.collected = true;
    return true;
  }
}

/** Croqueta desparramada al recibir daño: rebota, titila y desaparece. */
export class LooseCroqueta {
  age = 0;
  collected = false;

  constructor(
    public x: number,
    public y: number,
    public vx: number,
    public vy: number,
  ) {}

  get gone(): boolean {
    return this.collected || this.age >= OBJ.scatter.lifetime;
  }

  get blinking(): boolean {
    return this.age >= OBJ.scatter.blinkFrom;
  }

  step(map: CollisionMap): void {
    this.age++;
    const s = OBJ.scatter;
    this.vy += s.gravity;
    this.x += this.vx;
    this.y += this.vy;
    const solid = (dx: number, dy: number) => map.isSolid(this.x + dx, this.y + dy, Layer.A, this.vy >= 0 ? 'down' : 'up');
    if (this.vy > 0 && solid(0, s.radius)) {
      // Rebota en el piso: sale para arriba hasta quedar libre.
      while (solid(0, s.radius) && this.y > 0) this.y -= 1;
      this.vy = -this.vy * s.bounce;
    } else if (this.vy < 0 && solid(0, -s.radius)) {
      this.vy = 0;
    }
    const side = DIR_VEC[this.vx >= 0 ? 'right' : 'left'];
    if (this.vx !== 0 && map.isSolid(this.x + side.x * s.radius, this.y, Layer.A, this.vx > 0 ? 'right' : 'left')) {
      this.vx = -this.vx;
    }
  }

  tryCollect(touch: Box): boolean {
    if (this.gone || this.age < OBJ.scatter.pickupDelay) return false;
    if (!overlaps(touch, box(this.x, this.y, OBJ.scatter.radius, OBJ.scatter.radius))) return false;
    this.collected = true;
    return true;
  }
}

/** Desparrama `count` croquetas (hasta el máximo) desde (x, y), en dos círculos como el clásico. */
export function scatterCroquetas(x: number, y: number, count: number): LooseCroqueta[] {
  const s = OBJ.scatter;
  const n = Math.min(count, s.max);
  const out: LooseCroqueta[] = [];
  let angle = s.startAngle;
  let speed = s.speed;
  for (let i = 0; i < n; i++) {
    if (i === s.innerCount) {
      speed = s.speed / 2;
      angle = s.startAngle;
    }
    const rad = (angle * Math.PI) / 180;
    const vx = Math.cos(rad) * speed;
    const vy = -Math.sin(rad) * speed;
    // De a pares, espejadas.
    if (i % 2 === 0) {
      out.push(new LooseCroqueta(x, y, vx, vy));
    } else {
      out.push(new LooseCroqueta(x, y, -vx, vy));
      angle += s.angleStep;
    }
  }
  return out;
}
