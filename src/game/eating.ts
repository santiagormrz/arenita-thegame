import type { Bowl } from '../objects/Bowl';
import { OBJ } from '../objects/objectConstants';
import type { PhysicsInput, PlayerBody } from '../physics/player/PlayerBody';

function anyInput(i: PhysicsInput): boolean {
  return i.left || i.right || i.up || i.down || i.jumpHeld || i.jumpPressed;
}

/**
 * Comer del tazón: quieta, sin input y cerca de un tazón activado durante un rato → come.
 * Cualquier input la saca al instante. Es solo una animación: no da nada.
 */
export class EatTracker {
  private still = 0;
  eating = false;

  step(p: PlayerBody, input: PhysicsInput, bowls: readonly Bowl[]): boolean {
    const bowl = this.nearBowl(p, bowls);
    const quiet = bowl !== null && p.grounded && p.gsp === 0 && !p.hurt && !p.dead && !p.rolling && !anyInput(input);
    if (!quiet) {
      this.still = 0;
      this.eating = false;
      return false;
    }
    this.still++;
    if (!this.eating && this.still >= OBJ.bowl.eatDelay) {
      this.eating = true;
      // Se da vuelta hacia el tazón (solo cambia hacia dónde mira).
      if (bowl.x !== p.x) p.facing = bowl.x > p.x ? 1 : -1;
    }
    return this.eating;
  }

  reset(): void {
    this.still = 0;
    this.eating = false;
  }

  private nearBowl(p: PlayerBody, bowls: readonly Bowl[]): Bowl | null {
    const feet = p.y + p.heightRadius + 1;
    for (const b of bowls) {
      if (b.active && Math.abs(b.x - p.x) <= OBJ.bowl.eatDistance && Math.abs(feet - b.y) < 8) return b;
    }
    return null;
  }
}
