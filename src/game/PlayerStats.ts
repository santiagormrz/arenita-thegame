import { OBJ } from '../objects/objectConstants';
import type { MonitorKind } from '../objects/specs';
import { GAME } from './gameConstants';

/** Croquetas, vidas, puntaje y efectos activos de Arenita. Datos puros. */
export class PlayerStats {
  croquetas = 0;
  lives: number = GAME.startLives;
  score = 0;
  shield = false;
  /** Frames que le quedan a cada efecto. */
  invincible = 0;
  shoes = 0;
  invulnerable = 0;
  private nextLifeAt: number = GAME.croquetasPerLife;

  /** Suma croquetas; devuelve cuántas vidas extra ganó. */
  addCroquetas(n: number): number {
    this.croquetas += n;
    let gained = 0;
    while (this.croquetas >= this.nextLifeAt) {
      this.lives++;
      gained++;
      this.nextLifeAt += GAME.croquetasPerLife;
    }
    return gained;
  }

  /** Aplica el premio de un monitor; devuelve cuántas vidas extra ganó. */
  applyMonitor(kind: MonitorKind): number {
    const m = OBJ.monitor;
    this.score += m.score;
    switch (kind) {
      case 'croquetas':
        return this.addCroquetas(m.croquetas);
      case 'shield':
        this.shield = true;
        return 0;
      case 'shoes':
        this.shoes = m.shoesFrames;
        return 0;
      case 'invincible':
        this.invincible = m.invincibleFrames;
        return 0;
      case 'life':
        this.lives++;
        return 1;
    }
  }

  /** Puede recibir daño ahora. */
  get vulnerable(): boolean {
    return this.invincible === 0 && this.invulnerable === 0;
  }

  tick(): void {
    if (this.invincible > 0) this.invincible--;
    if (this.shoes > 0) this.shoes--;
    if (this.invulnerable > 0) this.invulnerable--;
  }

  /** Al reaparecer tras perder una vida: sin croquetas ni efectos. */
  clearForRespawn(): void {
    this.croquetas = 0;
    this.shield = false;
    this.invincible = this.shoes = this.invulnerable = 0;
    this.nextLifeAt = GAME.croquetasPerLife;
  }
}
