import { EnemyBase } from './EnemyBase';
import { ENEMY } from './enemyConstants';
import type { EnemyContext, EnemySpec } from './types';

/** Mosquito: flota en su lugar; si Arenita se acerca, la persigue en zigzag sin alejarse demasiado. */
export class Mosquito extends EnemyBase {
  chasing = false;

  constructor(spec: EnemySpec) {
    const c = ENEMY.mosquito;
    super('mosquito', spec, c.halfWidth, c.halfHeight);
  }

  get pose(): string {
    return 'mosquito';
  }

  protected act(ctx: EnemyContext): void {
    const c = ENEMY.mosquito;
    const dx = ctx.target.x - this.x;
    const dy = ctx.target.y - this.y;
    const near = Math.hypot(dx, dy) < c.sight;
    const home = Math.abs(this.x - this.spec.x) < c.leash;
    this.chasing = near && home;
    if (this.chasing) {
      this.facing = dx > 0 ? 1 : -1;
      this.x += Math.sign(dx) * Math.min(c.speed, Math.abs(dx));
      this.y += Math.sign(dy) * Math.min(c.speed * 0.5, Math.abs(dy)) + Math.sin(this.t * c.zigzagRate) * c.zigzag;
      return;
    }
    // Vuelve a su lugar y flota.
    const hx = this.spec.x - this.x;
    if (Math.abs(hx) > 1) {
      this.facing = hx > 0 ? 1 : -1;
      this.x += Math.sign(hx) * c.speed;
    }
    const targetY = this.spec.y + Math.sin(this.t * 0.05) * c.hoverAmplitude;
    this.y += Math.sign(targetY - this.y) * Math.min(c.speed, Math.abs(targetY - this.y));
  }
}
