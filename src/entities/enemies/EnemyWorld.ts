import type { View } from '../companion/ballEvent';
import { box, overlaps, touchBox, type Box } from '../../objects/geometry';
import type { PlayerBody } from '../../physics/player/PlayerBody';
import { createEnemy } from './createEnemy';
import { Critter, Poof, ScorePopup, type CritterKind } from './effects';
import { ENEMY } from './enemyConstants';
import { Pool } from './Pool';
import type { Enemy, EnemyContext, EnemySpec, Missile } from './types';

/** Los gatos de la banda: al vencerlos huyen. */
const STRAYS: ReadonlySet<string> = new Set(['skinny', 'chubby', 'thrower']);

/** Resultado de que un personaje toque enemigos en un paso. */
export interface Contact {
  /** Enemigos que eliminó. */
  defeated: Enemy[];
  /** Si la lastimó uno: desde qué x (para salir despedida hacia el otro lado). */
  hurtFrom: number | null;
}

/** Todos los enemigos de un nivel, con culling y los efectos que dejan (bichitos, puntos). */
export class EnemyWorld {
  enemies: Enemy[] = [];
  readonly critters = new Pool(() => new Critter());
  readonly popups = new Pool(() => new ScorePopup());
  readonly poofs = new Pool(() => new Poof());
  private defeatedCount = 0;

  constructor(private readonly specs: readonly EnemySpec[]) {
    this.reset();
  }

  /** Vuelven todos a su lugar (al reaparecer). */
  reset(): void {
    this.enemies = this.specs.map(createEnemy);
    this.critters.clear();
    this.popups.clear();
    this.poofs.clear();
  }

  /** Dentro de la cámara (con margen): solo esos se mueven y chocan. */
  isActive(e: Enemy, view: View): boolean {
    const m = ENEMY.activeMargin;
    const sx = e.spec.x;
    const sy = e.spec.y;
    const near = (x: number, y: number) => x >= view.x - m && x <= view.x + view.w + m && y >= view.y - m && y <= view.y + view.h + m;
    return e.alive && (near(e.x, e.y) || near(sx, sy));
  }

  step(ctx: EnemyContext, view: View): void {
    for (const e of this.enemies) if (this.isActive(e, view)) e.step(ctx);
    for (const c of this.critters.active()) c.step();
    for (const p of this.popups.active()) p.step();
    for (const p of this.poofs.active()) p.step();
  }

  /** Enemigos activos y presentes que tocan `b`. */
  touching(b: Box, view: View): Enemy[] {
    return this.enemies.filter((e) => e.present && this.isActive(e, view) && overlaps(b, e.hitbox()));
  }

  /**
   * Arenita toca enemigos: atacando (rodando, saltando) o invencible los elimina y rebota;
   * si no, la lastiman (salvo los aturdidos, que no lastiman).
   */
  touchLeader(p: PlayerBody, invincible: boolean, view: View): Contact {
    const out: Contact = { defeated: [], hurtFrom: null };
    if (p.dead) return out;
    const attacking = p.rolling || p.jumping || p.spindashing || invincible;
    for (const e of this.touching(touchBox(p), view)) {
      if (attacking) {
        out.defeated.push(e);
        bounce(p, e);
      } else if (e.stun === 0 && out.hurtFrom === null) {
        out.hurtFrom = e.x;
      }
    }
    // Lo que tiran (latas): lastima aunque esté saltando, salvo invencible.
    if (!invincible && out.hurtFrom === null) {
      const hit = this.missileTouching(touchBox(p), view);
      if (hit) out.hurtFrom = hit.x - Math.sign(hit.vx) * 8;
    }
    return out;
  }

  private missileTouching(b: Box, view: View): Missile | null {
    const h = ENEMY.stray.canHalfSize;
    for (const e of this.enemies) {
      if (!e.alive || !this.isActive(e, view)) continue;
      for (const m of e.missiles?.() ?? []) if (overlaps(b, box(m.x, m.y, h, h))) return m;
    }
    return null;
  }

  /** Alaska: con su salto o giro los elimina; si no, rebota (nunca muere). */
  touchCompanion(p: PlayerBody, canAttack: boolean, view: View): Contact {
    const out: Contact = { defeated: [], hurtFrom: null };
    for (const e of this.touching(touchBox(p), view)) {
      if (canAttack) {
        out.defeated.push(e);
        bounce(p, e);
      } else if (e.stun === 0 && out.hurtFrom === null) {
        out.hurtFrom = e.x;
      }
    }
    return out;
  }

  /** La pelota de Alaska rebotando (bonus). */
  touchBall(b: Box, view: View): Enemy[] {
    return this.touching(b, view);
  }

  /** Ladrido: aturde a los enemigos cerca de (x, y). Devuelve cuántos. */
  stunNear(x: number, y: number, radius: number, view: View): number {
    let n = 0;
    for (const e of this.enemies) {
      if (!e.present || !this.isActive(e, view) || Math.hypot(e.x - x, e.y - y) > radius) continue;
      e.stun = ENEMY.stunFrames;
      n++;
    }
    return n;
  }

  /** ¿Alguna onda de chirrido toca la caja `b`? */
  dazes(b: Box, view: View): boolean {
    for (const e of this.enemies) {
      if (!e.present || !this.isActive(e, view)) continue;
      const w = e.shockwave?.();
      if (!w) continue;
      const nx = Math.max(b.x0, Math.min(w.x, b.x1));
      const ny = Math.max(b.y0, Math.min(w.y, b.y1));
      if (Math.hypot(nx - w.x, ny - w.y) <= w.radius) return true;
    }
    return false;
  }

  /** Hay un enemigo despierto cerca (hace ladrar a Alaska). */
  anyNear(x: number, y: number, radius: number, view: View): boolean {
    return this.enemies.some((e) => e.present && e.stun === 0 && this.isActive(e, view) && Math.hypot(e.x - x, e.y - y) <= radius);
  }

  /** Elimina un enemigo: nubecita, bichito liberado y los puntos flotando. */
  defeat(e: Enemy, points: number): void {
    if (!e.alive) return;
    e.alive = false;
    this.poofs.acquire().start(e.x, e.y);
    if (STRAYS.has(e.kind)) this.critters.acquire().start(e.x, e.y, e.facing > 0 ? -1 : 1, 'strayFlee');
    else {
      const kind: CritterKind = this.defeatedCount % 2 === 0 ? 'butterfly' : 'bird';
      this.critters.acquire().start(e.x, e.y, this.defeatedCount % 4 < 2 ? 1 : -1, kind);
    }
    this.popups.acquire().start(e.x, e.y - 8, points);
    this.defeatedCount++;
  }
}

/** Rebote clásico al pegarle a un enemigo en el aire: cayendo, sale para arriba; subiendo, se frena un poco. */
function bounce(p: PlayerBody, e: Enemy): void {
  if (p.grounded) return;
  if (p.ysp > 0 && p.y < e.y) p.ysp = -p.ysp;
  else if (p.ysp < 0) p.ysp += ENEMY.bumpUpSlowdown;
}
