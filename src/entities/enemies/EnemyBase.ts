import { box, type Box } from '../../objects/geometry';
import type { Enemy, EnemyContext, EnemyKind, EnemySpec } from './types';

/** Lo común: posición, hitbox, aturdimiento. Cada enemigo implementa `act`. */
export abstract class EnemyBase implements Enemy {
  x: number;
  y: number;
  facing: 1 | -1 = -1;
  alive = true;
  stun = 0;
  /** Frames vividos (para animaciones y ciclos). */
  t = 0;

  constructor(
    readonly kind: EnemyKind,
    readonly spec: EnemySpec,
    readonly halfWidth: number,
    readonly halfHeight: number,
  ) {
    this.x = spec.x;
    this.y = spec.y;
  }

  get present(): boolean {
    return this.alive;
  }

  abstract get pose(): string;

  hitbox(): Box {
    return box(this.x, this.y, this.halfWidth, this.halfHeight);
  }

  step(ctx: EnemyContext): void {
    if (!this.alive) return;
    this.t++;
    if (this.stun > 0) {
      this.stun--;
      return;
    }
    this.act(ctx);
  }

  protected abstract act(ctx: EnemyContext): void;
}
