import { senseDistance } from '../../physics/collision/sensor';
import { Layer } from '../../physics/collision/types';
import { EnemyBase } from './EnemyBase';
import { ENEMY } from './enemyConstants';
import type { EnemyContext, EnemySpec } from './types';

export type RatState = 'sniff' | 'run' | 'skid';

/**
 * Rata: olfatea quieta; cuando ve a Arenita sale corriendo hacia ella, se pasa de largo, derrapa
 * (aviso) y da media vuelta. No se aleja de su lugar más que la correa, ni salta pozos.
 */
export class Rat extends EnemyBase {
  state: RatState = 'sniff';
  private timer = 0;

  constructor(spec: EnemySpec) {
    const c = ENEMY.rat;
    super('rat', spec, c.halfWidth, c.halfHeight);
  }

  get pose(): string {
    return { sniff: 'ratSniff', run: 'ratRun', skid: 'ratSkid' }[this.state];
  }

  protected act(ctx: EnemyContext): void {
    const c = ENEMY.rat;
    const dx = ctx.target.x - this.x;
    switch (this.state) {
      case 'sniff':
        if (Math.abs(dx) < c.sight && Math.abs(ctx.target.y - this.y) < c.sightHeight) {
          this.facing = dx > 0 ? 1 : -1;
          this.state = 'run';
        }
        return;
      case 'skid':
        this.slide(ctx, c.skidSpeed * (this.timer / c.skidFrames));
        if (--this.timer <= 0) {
          this.facing = this.facing > 0 ? -1 : 1;
          this.state = 'run';
        }
        return;
      case 'run': {
        const nx = this.x + this.facing * c.speed;
        const passed = dx * this.facing < -c.overshoot;
        const tooFar = Math.abs(nx - this.spec.x) > c.leash;
        const wall = ctx.map.isSolid(nx + this.facing * (this.halfWidth + 1), this.y, Layer.A, this.facing > 0 ? 'right' : 'left');
        const ground = senseDistance(ctx.map, nx + this.facing * this.halfWidth, this.y + this.halfHeight, 'down', Layer.A, 10, 10);
        if (wall || ground === null || tooFar || passed) {
          this.state = 'skid';
          this.timer = c.skidFrames;
          return;
        }
        this.x = nx;
        this.followFloor(ctx);
        return;
      }
    }
  }

  /** Se desliza en el derrape sin meterse en paredes ni caerse de un borde. */
  private slide(ctx: EnemyContext, speed: number): void {
    const nx = this.x + this.facing * speed;
    const wall = ctx.map.isSolid(nx + this.facing * (this.halfWidth + 1), this.y, Layer.A, this.facing > 0 ? 'right' : 'left');
    const ground = senseDistance(ctx.map, nx + this.facing * this.halfWidth, this.y + this.halfHeight, 'down', Layer.A, 10, 10);
    if (wall || ground === null) return;
    this.x = nx;
    this.followFloor(ctx);
  }

  private followFloor(ctx: EnemyContext): void {
    const under = senseDistance(ctx.map, this.x, this.y + this.halfHeight, 'down', Layer.A, 10, 10);
    if (under !== null) this.y += under;
  }
}
