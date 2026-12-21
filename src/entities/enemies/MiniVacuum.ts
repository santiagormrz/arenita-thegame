import { senseDistance } from '../../physics/collision/sensor';
import { Layer } from '../../physics/collision/types';
import { EnemyBase } from './EnemyBase';
import { ENEMY } from './enemyConstants';
import type { EnemyContext, EnemySpec } from './types';

/** Mini aspiradora robot: patrulla el piso de un lado a otro; se frena un momento antes de girar. */
export class MiniVacuum extends EnemyBase {
  private pause = 0;

  constructor(spec: EnemySpec) {
    const c = ENEMY.vacuum;
    super('vacuum', spec, c.halfWidth, c.halfHeight);
  }

  get pose(): string {
    return this.pause > 0 ? 'vacuumTurn' : 'vacuum';
  }

  protected act(ctx: EnemyContext): void {
    const c = ENEMY.vacuum;
    if (this.pause > 0) {
      if (--this.pause === 0) this.facing = this.facing > 0 ? -1 : 1;
      return;
    }
    const nx = this.x + this.facing * c.speed;
    const tooFar = Math.abs(nx - this.spec.x) > c.patrol;
    const wall = ctx.map.isSolid(nx + this.facing * (this.halfWidth + 1), this.y, Layer.A, this.facing > 0 ? 'right' : 'left');
    const ground = senseDistance(ctx.map, nx + this.facing * this.halfWidth, this.y + this.halfHeight, 'down', Layer.A, 8, 8);
    if (tooFar || wall || ground === null) {
      this.pause = c.turnPause;
      return;
    }
    this.x = nx;
    // Sigue el piso (pendientes suaves).
    const under = senseDistance(ctx.map, this.x, this.y + this.halfHeight, 'down', Layer.A, 8, 8);
    if (under !== null) this.y += under;
  }
}
