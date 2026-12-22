import { box, type Box } from '../../objects/geometry';
import { Layer, type CollisionMap } from '../../physics/collision/types';
import { EnemyBase } from './EnemyBase';
import { ENEMY } from './enemyConstants';
import type { EnemyContext, EnemySpec } from './types';

/** Sobre qué camina: piso, techo, o pared a su derecha / a su izquierda. */
export type RoachSurface = 'floor' | 'ceiling' | 'wallRight' | 'wallLeft';

/** Giro del dibujo (grados, horario) y dirección "hacia adelante" (facing = 1) de cada superficie. */
const SURFACE: Readonly<Record<RoachSurface, { angle: number; tx: number; ty: number; nx: number; ny: number }>> = {
  floor: { angle: 0, tx: 1, ty: 0, nx: 0, ny: -1 },
  ceiling: { angle: 180, tx: -1, ty: 0, nx: 0, ny: 1 },
  wallRight: { angle: -90, tx: 0, ty: -1, nx: -1, ny: 0 },
  wallLeft: { angle: 90, tx: 0, ty: 1, nx: 1, ny: 0 },
};

const solid = (map: CollisionMap, x: number, y: number) => map.isSolid(Math.floor(x), Math.floor(y), Layer.A, 'down') || map.isSolid(Math.floor(x), Math.floor(y), Layer.A, 'up');

/**
 * Cucaracha: camina pegada a la superficie más cercana (piso, pared o techo) y da media vuelta
 * en las puntas. Cerca de Arenita corre más rápido; las del techo se dejan caer si pasa abajo.
 */
export class Cockroach extends EnemyBase {
  surface: RoachSurface = 'floor';
  falling = false;
  private vy = 0;

  constructor(spec: EnemySpec) {
    const c = ENEMY.roach;
    super('roach', spec, c.halfLength, c.halfHeight);
    this.facing = 1;
    this.surface = 'floor';
  }

  get pose(): string {
    return this.falling ? 'roachFall' : 'roachCrawl';
  }

  get angle(): number {
    return this.falling ? 180 : SURFACE[this.surface].angle;
  }

  override hitbox(): Box {
    const c = ENEMY.roach;
    const sideways = this.surface === 'wallLeft' || this.surface === 'wallRight';
    return sideways && !this.falling ? box(this.x, this.y, c.halfHeight, c.halfLength) : box(this.x, this.y, c.halfLength, c.halfHeight);
  }

  /** Se pega a la superficie más cercana (la primera vez que se mueve). */
  private settled = false;
  private settle(map: CollisionMap): void {
    this.settled = true;
    const c = ENEMY.roach;
    let best: { s: RoachSurface; d: number } | null = null;
    for (const s of ['floor', 'ceiling', 'wallRight', 'wallLeft'] as const) {
      const { nx, ny } = SURFACE[s];
      for (let d = 0; d <= c.reach; d++) {
        if (solid(map, this.x - nx * d, this.y - ny * d)) {
          if (!best || d < best.d) best = { s, d };
          break;
        }
      }
    }
    if (!best) return;
    this.surface = best.s;
    const { nx, ny } = SURFACE[best.s];
    // Queda apoyada: el centro a halfHeight de la superficie.
    const gap = best.d - 1 - c.halfHeight;
    this.x -= nx * gap;
    this.y -= ny * gap;
  }

  protected act(ctx: EnemyContext): void {
    if (!this.settled) this.settle(ctx.map);
    const c = ENEMY.roach;
    if (this.falling) {
      this.vy = Math.min(this.vy + c.gravity, c.maxFall);
      const ny = this.y + this.vy;
      if (solid(ctx.map, this.x, ny + c.halfHeight + 1)) {
        let y = Math.floor(ny);
        while (solid(ctx.map, this.x, y + c.halfHeight + 1) && y > this.y - 8) y--;
        this.y = y;
        this.falling = false;
        this.surface = 'floor';
        this.facing = ctx.target.x > this.x ? 1 : -1;
      } else this.y = ny;
      return;
    }
    const dx = ctx.target.x - this.x;
    const dy = ctx.target.y - this.y;
    if (this.surface === 'ceiling' && Math.abs(dx) < c.dropRange && dy > 0 && dy < c.dropDepth) {
      this.falling = true;
      this.vy = 0;
      return;
    }
    const near = Math.hypot(dx, dy) < c.scurryRange;
    const speed = near ? c.scurrySpeed : c.speed;
    const { tx, ty, nx, ny } = SURFACE[this.surface];
    const mx = tx * this.facing * speed;
    const my = ty * this.facing * speed;
    const nxp = this.x + mx;
    const nyp = this.y + my;
    const lead = c.halfLength + 1;
    // Adelante: ¿choca? Abajo de la punta delantera: ¿sigue habiendo superficie?
    const blocked = solid(ctx.map, nxp + tx * this.facing * lead, nyp + ty * this.facing * lead);
    const footX = nxp + tx * this.facing * (c.halfLength - 2) - nx * (c.halfHeight + 2);
    const footY = nyp + ty * this.facing * (c.halfLength - 2) - ny * (c.halfHeight + 2);
    const tooFar = Math.hypot(nxp - this.spec.x, nyp - this.spec.y) > c.leash;
    if (blocked || !solid(ctx.map, footX, footY) || tooFar) {
      this.facing = this.facing > 0 ? -1 : 1;
      return;
    }
    this.x = nxp;
    this.y = nyp;
    // En el piso sigue las pendientes suaves.
    if (this.surface === 'floor') {
      let k = 0;
      while (solid(ctx.map, this.x, this.y + c.halfHeight) && k++ < 4) this.y--;
      k = 0;
      while (!solid(ctx.map, this.x, this.y + c.halfHeight + 1) && k++ < 4) this.y++;
    }
  }
}
