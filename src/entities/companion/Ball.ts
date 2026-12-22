import { senseDistance } from '../../physics/collision/sensor';
import { Layer, type CollisionMap } from '../../physics/collision/types';
import { BALL } from './ballConstants';

/** Pelota de Alaska: pica contra el piso, rebota en paredes y rueda frenando de a poco. */
export class Ball {
  vx: number;
  vy: number;
  /** Ángulo visual (grados) para hacerla girar al rodar. */
  spin = 0;
  grounded = false;
  /** Picó contra el piso o una pared en el último paso, y con qué velocidad (para el sonido). */
  bounced = 0;

  constructor(
    public x: number,
    public y: number,
    vx: number,
    vy: number,
  ) {
    this.vx = vx;
    this.vy = vy;
  }

  /** Bonus: mientras rebota (no rodando) elimina enemigos que toque. Se conecta en la Fase 6. */
  get hitsEnemies(): boolean {
    return BALL.killsEnemies && !this.grounded;
  }

  /** Le da un revoleo: hacia arriba y en la dirección `dir`. */
  toss(dir: 1 | -1): void {
    this.vx = dir * BALL.speed;
    this.vy = -BALL.bounceSpeed;
    this.grounded = false;
  }

  step(map: CollisionMap): void {
    const r = BALL.radius;
    this.bounced = 0;
    if (!this.grounded) this.vy += BALL.gravity;
    this.x += this.vx;
    this.y += this.vy;

    // Paredes.
    const side = this.vx >= 0 ? 'right' : 'left';
    const wall = senseDistance(map, this.x + Math.sign(this.vx || 1) * r, this.y, side, Layer.A, r, r);
    if (wall !== null && wall < 0) {
      this.x += Math.sign(this.vx || 1) * wall;
      this.vx = -this.vx;
      this.bounced = Math.abs(this.vx);
    }

    // Piso.
    const floor = senseDistance(map, this.x, this.y + r, 'down', Layer.A, r * 2, r * 2);
    if (floor !== null && floor <= 0 && this.vy >= 0) {
      this.y += floor;
      if (this.vy > BALL.minBounceSpeed) {
        this.bounced = Math.max(this.bounced, this.vy);
        this.vy = -this.vy * BALL.restitution;
        this.grounded = false;
      } else {
        this.vy = 0;
        this.grounded = true;
      }
    } else if (this.grounded && (floor === null || floor > 1)) {
      this.grounded = false; // se cayó de un borde
    } else if (this.grounded && floor !== null) {
      this.y += floor; // sigue el piso
    }

    if (this.grounded) this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx), BALL.rollFriction);
    this.spin = (this.spin + (this.vx / r) * (180 / Math.PI)) % 360;
  }
}
