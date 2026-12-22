import { EnemyBase } from './EnemyBase';
import { ENEMY } from './enemyConstants';
import type { EnemyContext, EnemySpec, Shockwave } from './types';

export type CicadaState = 'idle' | 'warn' | 'chirp';

/**
 * Chicharra robot: posada en un tronco o un poste. Cuando Arenita se acerca, vibra (aviso) y larga
 * un chirrido: una onda que crece y marea a quien toca (no lastima). Después descansa un rato.
 */
export class Cicada extends EnemyBase {
  state: CicadaState = 'idle';
  private timer = 0;
  private rest = 0;

  constructor(spec: EnemySpec) {
    const c = ENEMY.cicada;
    super('cicada', spec, c.halfWidth, c.halfHeight);
  }

  get pose(): string {
    return { idle: 'cicada', warn: 'cicadaWarn', chirp: 'cicadaChirp' }[this.state];
  }

  /** La onda del chirrido, mientras suena. */
  shockwave(): Shockwave | null {
    if (this.state !== 'chirp' || this.stun > 0) return null;
    const c = ENEMY.cicada;
    const t = 1 - this.timer / c.chirpFrames;
    return { x: this.x, y: this.y, radius: c.waveMin + (c.waveMax - c.waveMin) * t };
  }

  protected act(ctx: EnemyContext): void {
    const c = ENEMY.cicada;
    const dx = ctx.target.x - this.x;
    switch (this.state) {
      case 'idle':
        if (this.rest > 0) {
          this.rest--;
          return;
        }
        if (Math.hypot(dx, ctx.target.y - this.y) < c.sight) {
          this.facing = dx > 0 ? 1 : -1;
          this.state = 'warn';
          this.timer = c.telegraph;
        }
        return;
      case 'warn':
        if (--this.timer <= 0) {
          this.state = 'chirp';
          this.timer = c.chirpFrames;
        }
        return;
      case 'chirp':
        if (--this.timer <= 0) {
          this.state = 'idle';
          this.rest = c.rest;
        }
        return;
    }
  }
}
