import { EnemyBase } from './EnemyBase';
import { ENEMY } from './enemyConstants';
import type { EnemyContext, EnemySpec } from './types';

export type PigeonState = 'perch' | 'warn' | 'dive' | 'leave' | 'gone';

/** Paloma: posada arriba; si Arenita pasa abajo, se esponja (aviso), se tira en picada y se va volando. */
export class Pigeon extends EnemyBase {
  state: PigeonState = 'perch';
  private timer = 0;
  private vx = 0;
  private vy = 0;
  private diveY = 0;

  constructor(spec: EnemySpec) {
    const c = ENEMY.pigeon;
    super('pigeon', spec, c.halfWidth, c.halfHeight);
  }

  override get present(): boolean {
    return this.alive && this.state !== 'gone';
  }

  get pose(): string {
    return { perch: 'pigeon', warn: 'pigeonWarn', dive: 'pigeonDive', leave: 'pigeonFly', gone: 'pigeon' }[this.state];
  }

  protected act(ctx: EnemyContext): void {
    const c = ENEMY.pigeon;
    const dx = ctx.target.x - this.x;
    switch (this.state) {
      case 'perch':
        if (Math.abs(dx) < c.sight && ctx.target.y > this.y) {
          this.facing = dx > 0 ? 1 : -1;
          this.state = 'warn';
          this.timer = c.telegraph;
        }
        return;
      case 'warn': {
        if (--this.timer > 0) return;
        // Apunta a donde está Arenita al terminar el aviso.
        const dy = ctx.target.y - this.y;
        const len = Math.max(1, Math.hypot(dx, dy));
        this.vx = (dx / len) * c.diveSpeed;
        this.vy = (dy / len) * c.diveSpeed;
        this.diveY = ctx.target.y;
        this.facing = this.vx >= 0 ? 1 : -1;
        this.state = 'dive';
        return;
      }
      case 'dive':
        this.x += this.vx;
        this.y += this.vy;
        if (this.y >= this.diveY) {
          this.state = 'leave';
          this.timer = c.leaveFrames;
        }
        return;
      case 'leave':
        this.x += this.facing * c.leaveSpeedX;
        this.y -= c.leaveSpeedY;
        if (--this.timer <= 0) this.state = 'gone';
        return;
      case 'gone':
        return;
    }
  }
}
