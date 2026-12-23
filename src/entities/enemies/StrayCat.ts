import { senseDistance } from '../../physics/collision/sensor';
import { Layer } from '../../physics/collision/types';
import { EnemyBase } from './EnemyBase';
import { ENEMY } from './enemyConstants';
import type { EnemyContext, EnemySpec, Missile } from './types';

export type StrayVariant = 'skinny' | 'chubby' | 'thrower';
export type StrayState = 'walk' | 'run' | 'sit' | 'crouch' | 'charge' | 'rest' | 'back' | 'wind' | 'throw';

const POSES: Record<StrayVariant, Partial<Record<StrayState, string>>> = {
  skinny: { walk: 'skinnyWalk', run: 'skinnyRun' },
  chubby: { sit: 'chubbySit', crouch: 'chubbyCrouch', charge: 'chubbyRun', rest: 'chubbyPant', back: 'chubbyWalk' },
  thrower: { sit: 'throwerSit', wind: 'throwerWind', throw: 'throwerThrow' },
};

/**
 * Gatos secuaces de la banda del barrio:
 * - el Flaco (`skinny`) patrulla su tramo y, si ve a Arenita, corre hacia ella;
 * - el Gordo (`chubby`) espera sentado, se agazapa (aviso) y embiste derecho, y queda cansado;
 * - el Tirador (`thrower`) se sienta arriba y tira latas en arco.
 * No se alejan de su lugar ni se tiran a un pozo.
 */
export class StrayCat extends EnemyBase {
  state: StrayState;
  private timer = 0;
  private cans: Missile[] = [];

  constructor(
    readonly variant: StrayVariant,
    spec: EnemySpec,
  ) {
    const c = ENEMY.stray;
    super(variant, spec, c.halfWidth, c.halfHeight);
    this.state = variant === 'skinny' ? 'walk' : 'sit';
  }

  get pose(): string {
    return POSES[this.variant][this.state] ?? `${this.variant}Walk`;
  }

  missiles(): readonly Missile[] {
    return this.cans;
  }

  private sees(ctx: EnemyContext): boolean {
    const c = ENEMY.stray;
    // El Tirador está arriba: mira hacia abajo bastante más.
    const below = this.variant === 'thrower' ? c.throwerSightBelow : c.sightHeight;
    const dy = ctx.target.y - this.y;
    return Math.abs(ctx.target.x - this.x) < c.sight && dy < below && -dy < c.sightHeight;
  }

  override step(ctx: EnemyContext): void {
    // Las latas siguen volando aunque el Tirador esté aturdido.
    if (this.alive) this.stepCans(ctx);
    super.step(ctx);
  }

  protected act(ctx: EnemyContext): void {
    if (this.variant === 'skinny') this.actSkinny(ctx);
    else if (this.variant === 'chubby') this.actChubby(ctx);
    else this.actThrower(ctx);
  }

  private actSkinny(ctx: EnemyContext): void {
    const c = ENEMY.stray;
    const chasing = this.sees(ctx);
    this.state = chasing ? 'run' : 'walk';
    if (chasing && Math.abs(ctx.target.x - this.x) > 6) this.facing = ctx.target.x > this.x ? 1 : -1;
    if (!this.move(ctx, chasing ? c.skinnyRun : c.skinnyWalk)) this.facing = this.facing > 0 ? -1 : 1;
  }

  private actChubby(ctx: EnemyContext): void {
    const c = ENEMY.stray;
    switch (this.state) {
      case 'sit':
        if (this.sees(ctx)) {
          this.facing = ctx.target.x > this.x ? 1 : -1;
          this.state = 'crouch';
          this.timer = c.crouch;
        }
        return;
      case 'crouch':
        if (--this.timer <= 0) {
          this.state = 'charge';
          this.timer = c.chargeFrames;
        }
        return;
      case 'charge':
        if (!this.move(ctx, c.chargeSpeed) || --this.timer <= 0) {
          this.state = 'rest';
          this.timer = c.rest;
        }
        return;
      case 'rest':
        if (--this.timer <= 0) this.state = 'back';
        return;
      case 'back': {
        // Vuelve caminando a su lugar y se sienta.
        const dx = this.spec.x - this.x;
        if (Math.abs(dx) <= c.walkBack) {
          this.x = this.spec.x;
          this.state = 'sit';
          return;
        }
        this.facing = dx > 0 ? 1 : -1;
        if (!this.move(ctx, c.walkBack)) this.state = 'sit';
        return;
      }
      default:
        this.state = 'sit';
    }
  }

  private actThrower(ctx: EnemyContext): void {
    const c = ENEMY.stray;
    this.facing = ctx.target.x > this.x ? 1 : -1;
    switch (this.state) {
      case 'sit':
        if (++this.timer >= c.throwEvery && this.sees(ctx)) {
          this.state = 'wind';
          this.timer = c.windUp;
        }
        return;
      case 'wind':
        if (--this.timer > 0) return;
        this.throwCan(ctx);
        this.state = 'throw';
        this.timer = 12;
        return;
      case 'throw':
        if (--this.timer <= 0) this.state = 'sit';
        return;
      default:
        this.state = 'sit';
    }
  }

  /** Tira una lata en arco hacia donde está Arenita. */
  private throwCan(ctx: EnemyContext): void {
    const c = ENEMY.stray;
    const y = this.y - this.halfHeight;
    // Tiempo hasta volver a la altura de Arenita (o más abajo).
    const drop = Math.max(0, ctx.target.y - y);
    const air = (-c.canVy + Math.sqrt(c.canVy * c.canVy + 2 * c.canGravity * drop)) / c.canGravity;
    const vx = Math.max(-c.canMaxVx, Math.min(c.canMaxVx, (ctx.target.x - this.x) / air));
    this.cans.push({ x: this.x, y, vx, vy: c.canVy });
  }

  private stepCans(ctx: EnemyContext): void {
    const c = ENEMY.stray;
    for (const m of this.cans) {
      m.x += m.vx;
      m.vy += c.canGravity;
      m.y += m.vy;
    }
    // Se rompen contra el piso o las paredes.
    this.cans = this.cans.filter((m) => !ctx.map.isSolid(m.x, m.y + c.canHalfSize, Layer.A, 'down') && m.y < this.spec.y + 600);
  }

  /** Avanza; devuelve false si hay pared, pozo o se alejaría de su lugar (no se mueve). */
  private move(ctx: EnemyContext, speed: number): boolean {
    const c = ENEMY.stray;
    const nx = this.x + this.facing * speed;
    const wall = ctx.map.isSolid(nx + this.facing * (this.halfWidth + 1), this.y, Layer.A, this.facing > 0 ? 'right' : 'left');
    const ground = senseDistance(ctx.map, nx + this.facing * this.halfWidth, this.y + this.halfHeight, 'down', Layer.A, 10, 10);
    if (wall || ground === null || Math.abs(nx - this.spec.x) > c.leash) return false;
    this.x = nx;
    const under = senseDistance(ctx.map, this.x, this.y + this.halfHeight, 'down', Layer.A, 10, 10);
    if (under !== null) this.y += under;
    return true;
  }
}
