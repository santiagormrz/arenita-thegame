import { Layer } from '../../physics/collision/types';
import { EnemyBase } from './EnemyBase';
import { ENEMY } from './enemyConstants';
import type { EnemyContext, EnemySpec, Missile } from './types';

export type SprinklerState = 'idle' | 'rise' | 'spray' | 'rest';

/**
 * Aspersor de jardín robot: escondido en el pasto (solo asoma la cabeza). Cuando Arenita se
 * acerca, sube (aviso) y larga una ráfaga de chorros en abanico hacia ella; después baja y
 * descansa. Se rompe saltándole encima o rodando, como cualquier enemigo. Las gotas lastiman.
 */
export class Sprinkler extends EnemyBase {
  state: SprinklerState = 'idle';
  private timer = 0;
  private shots = 0;
  private drops: Missile[] = [];

  constructor(spec: EnemySpec) {
    const c = ENEMY.sprinkler;
    super('sprinkler', spec, c.halfWidth, c.halfHeight);
  }

  get pose(): string {
    return { idle: 'sprinklerIdle', rise: 'sprinklerRise', spray: 'sprinklerSpray', rest: 'sprinklerIdle' }[this.state];
  }

  missiles(): readonly Missile[] {
    return this.drops;
  }

  private sees(ctx: EnemyContext): boolean {
    const c = ENEMY.sprinkler;
    return Math.abs(ctx.target.x - this.x) < c.sight && Math.abs(ctx.target.y - this.y) < c.sightHeight;
  }

  protected act(ctx: EnemyContext): void {
    const c = ENEMY.sprinkler;
    this.stepDrops(ctx);
    switch (this.state) {
      case 'idle':
        if (this.sees(ctx)) {
          this.state = 'rise';
          this.timer = c.rise;
        }
        return;
      case 'rise':
        this.facing = ctx.target.x > this.x ? 1 : -1;
        if (--this.timer > 0) return;
        this.state = 'spray';
        this.shots = 0;
        this.timer = 0;
        return;
      case 'spray':
        if (this.timer-- > 0) return;
        this.shoot(ctx);
        this.timer = c.every;
        if (++this.shots >= c.burst) {
          this.state = 'rest';
          this.timer = c.rest;
        }
        return;
      case 'rest':
        if (--this.timer <= 0) this.state = 'idle';
        return;
    }
  }

  /** Una gota en arco hacia Arenita; las de la ráfaga se abren en abanico alrededor. */
  private shoot(ctx: EnemyContext): void {
    const c = ENEMY.sprinkler;
    const y = this.y - this.halfHeight;
    const drop = Math.max(0, ctx.target.y - y);
    const air = (-c.dropVy + Math.sqrt(c.dropVy * c.dropVy + 2 * c.dropGravity * drop)) / c.dropGravity;
    const aim = (ctx.target.x - this.x) / air;
    const fan = (this.shots - (c.burst - 1) / 2) * c.spread;
    const vx = Math.max(-c.dropMaxVx, Math.min(c.dropMaxVx, aim + fan));
    this.drops.push({ x: this.x, y, vx, vy: c.dropVy, look: 'drop' });
  }

  private stepDrops(ctx: EnemyContext): void {
    const c = ENEMY.sprinkler;
    for (const m of this.drops) {
      m.x += m.vx;
      m.vy += c.dropGravity;
      m.y += m.vy;
    }
    this.drops = this.drops.filter((m) => !(m.vy > 0 && ctx.map.isSolid(m.x, m.y + 3, Layer.A, 'down')) && m.y < this.spec.y + 400);
  }
}
