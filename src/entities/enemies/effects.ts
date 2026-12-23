import { ENEMY } from './enemyConstants';

/** `strayFlee`: un gato de la banda que sale corriendo (no es un robot: no libera bichitos). */
export type CritterKind = 'butterfly' | 'bird' | 'strayFlee';

/** Bichito liberado al eliminar un enemigo: se va volando. */
export class Critter {
  active = false;
  x = 0;
  y = 0;
  dir: 1 | -1 = 1;
  age = 0;
  kind: CritterKind = 'butterfly';

  start(x: number, y: number, dir: 1 | -1, kind: CritterKind): void {
    this.x = x;
    this.y = y;
    this.dir = dir;
    this.kind = kind;
    this.age = 0;
  }

  step(): void {
    const c = ENEMY.critter;
    this.age++;
    if (this.kind === 'strayFlee') {
      // Sale disparado con saltitos asustados y se va antes.
      this.x += this.dir * c.fleeSpeed;
      this.y += this.age < 8 ? -2 : this.age < 16 ? 2 : 0;
      if (this.age >= c.fleeLifetime) this.active = false;
      return;
    }
    this.x += this.dir * c.speed;
    // Mariposa: sube ondulando; pajarito: aletea a saltos.
    this.y -= this.kind === 'butterfly' ? c.rise + Math.sin(this.age * 0.2) * 0.8 : this.age % 16 < 8 ? c.rise * 2 : 0;
    if (this.age >= c.lifetime) this.active = false;
  }
}

/** Puntos que suben donde murió el enemigo. */
export class ScorePopup {
  active = false;
  x = 0;
  y = 0;
  points = 0;
  age = 0;

  start(x: number, y: number, points: number): void {
    this.x = x;
    this.y = y;
    this.points = points;
    this.age = 0;
  }

  step(): void {
    this.age++;
    this.y -= ENEMY.popup.rise;
    if (this.age >= ENEMY.popup.lifetime) this.active = false;
  }
}

/** Nubecita al reventar un enemigo. */
export class Poof {
  active = false;
  x = 0;
  y = 0;
  age = 0;

  start(x: number, y: number): void {
    this.x = x;
    this.y = y;
    this.age = 0;
  }

  step(): void {
    if (++this.age >= ENEMY.poof.lifetime) this.active = false;
  }
}
