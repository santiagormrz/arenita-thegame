import { EnemyBase } from './EnemyBase';
import { ENEMY } from './enemyConstants';
import type { EnemySpec } from './types';

/** Pescado robot: espera escondido abajo (en el agua o un pozo) y salta derecho para arriba. */
export class RobotFish extends EnemyBase {
  vy = 0;
  private wait: number = ENEMY.fish.wait / 2;

  constructor(spec: EnemySpec) {
    const c = ENEMY.fish;
    super('fish', spec, c.halfWidth, c.halfHeight);
  }

  /** Escondido abajo no choca. */
  override get present(): boolean {
    return this.alive && this.wait === 0;
  }

  get pose(): string {
    return this.vy < 0 ? 'fishUp' : 'fishDown';
  }

  protected act(): void {
    const c = ENEMY.fish;
    if (this.wait > 0) {
      if (--this.wait === 0) this.vy = -c.jumpSpeed;
      return;
    }
    this.y += this.vy;
    this.vy += c.gravity;
    if (this.vy > 0 && this.y >= this.spec.y) {
      this.y = this.spec.y;
      this.vy = 0;
      this.wait = c.wait;
    }
  }
}
