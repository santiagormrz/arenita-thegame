import { senseDistance } from '../../physics/collision/sensor';
import { Layer } from '../../physics/collision/types';
import { EnemyBase } from './EnemyBase';
import { ENEMY } from './enemyConstants';
import type { EnemyContext, EnemySpec } from './types';

export type BagState = 'idle' | 'crouch' | 'hop' | 'rest';

/**
 * Bolsa de basura robot: quieta en la vereda; cuando Arenita se acerca se achata (aviso) y salta
 * hacia ella, cae, descansa y vuelve a saltar. No salta a un pozo ni se aleja de su lugar.
 */
export class TrashBag extends EnemyBase {
  state: BagState = 'idle';
  private timer = 0;
  private vx = 0;
  private vy = 0;

  constructor(spec: EnemySpec) {
    const c = ENEMY.bag;
    super('bag', spec, c.halfWidth, c.halfHeight);
  }

  get pose(): string {
    return { idle: 'bagIdle', crouch: 'bagCrouch', hop: 'bagHop', rest: 'bagIdle' }[this.state];
  }

  private sees(ctx: EnemyContext): boolean {
    const c = ENEMY.bag;
    return Math.abs(ctx.target.x - this.x) < c.sight && Math.abs(ctx.target.y - this.y) < c.sightHeight;
  }

  protected act(ctx: EnemyContext): void {
    const c = ENEMY.bag;
    switch (this.state) {
      case 'idle':
        if (this.sees(ctx)) {
          this.facing = ctx.target.x > this.x ? 1 : -1;
          this.state = 'crouch';
          this.timer = c.crouch;
        }
        return;
      case 'crouch': {
        if (--this.timer > 0) return;
        this.facing = ctx.target.x > this.x ? 1 : -1;
        // Salta hacia Arenita, salvo que se aleje mucho o haya un pozo donde caería: ahí salta en el lugar.
        const air = (2 * c.hopY) / c.gravity;
        const landX = this.x + this.facing * c.hopX * air;
        const ground = senseDistance(ctx.map, landX, this.y + this.halfHeight, 'down', Layer.A, 32, 32);
        const ok = ground !== null && Math.abs(landX - this.spec.x) <= c.leash;
        this.vx = ok ? this.facing * c.hopX : 0;
        this.vy = -c.hopY;
        this.state = 'hop';
        return;
      }
      case 'hop': {
        const nx = this.x + this.vx;
        if (ctx.map.isSolid(nx + Math.sign(this.vx) * (this.halfWidth + 1), this.y, Layer.A, this.vx > 0 ? 'right' : 'left')) this.vx = 0;
        this.x += this.vx;
        this.vy += c.gravity;
        if (this.vy > 0) {
          const feet = Math.floor(this.y + this.halfHeight);
          const under = senseDistance(ctx.map, this.x, feet, 'down', Layer.A, Math.ceil(this.vy) + 2, 8);
          if (under !== null && feet + under - (this.y + this.halfHeight) <= this.vy) {
            this.y = feet + under - this.halfHeight;
            this.state = 'rest';
            this.timer = c.rest;
            return;
          }
        }
        this.y += this.vy;
        return;
      }
      case 'rest':
        if (--this.timer > 0) return;
        this.state = this.sees(ctx) ? 'crouch' : 'idle';
        this.timer = c.crouch;
        return;
    }
  }
}
