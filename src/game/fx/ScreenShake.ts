import { SHAKE } from './fxConstants';

/**
 * Sacudida de la cámara: una patada con fuerza y duración que se apaga sola. La escena suma
 * `offset` al scroll. Determinista (sin azar), para que se pueda testear. Puro.
 */
export class ScreenShake {
  private power = 0;
  private frames = 0;
  private left = 0;
  private t = 0;
  /** Apagada desde Opciones: no se mueve nada. */
  enabled = true;

  kick(k: { power: number; frames: number }): void {
    if (!this.enabled) return;
    // La más fuerte manda; si llega otra mientras dura, se estira.
    const current = this.left > 0 ? (this.power * this.left) / this.frames : 0;
    if (k.power >= current) {
      this.power = Math.min(SHAKE.maxPower, k.power);
      this.frames = this.left = Math.max(1, k.frames);
    }
  }

  step(): void {
    this.t++;
    if (this.left > 0) this.left--;
  }

  get active(): boolean {
    return this.enabled && this.left > 0;
  }

  /** Desplazamiento de este paso, en píxeles enteros. */
  get offset(): { x: number; y: number } {
    if (!this.active) return { x: 0, y: 0 };
    const a = (this.power * this.left) / this.frames;
    return { x: Math.round(Math.sin(this.t * 2.3) * a), y: Math.round(Math.cos(this.t * 3.7) * a * 0.7) };
  }
}
