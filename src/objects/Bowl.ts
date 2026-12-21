import type { PlayerBody } from '../physics/player/PlayerBody';
import { sweptOverlaps, type Box } from './geometry';
import { OBJ } from './objectConstants';

/**
 * Tazón de Arenita (checkpoint). Se activa al pasar a cualquier velocidad (detección por
 * barrido entre el paso anterior y el actual) y no toca a Arenita: ni velocidad ni estado.
 */
export class Bowl {
  active = false;
  /** Frames desde que se activó (animación de llenado). */
  fill = 0;
  readonly zone: Box;

  constructor(
    readonly x: number,
    /** Piso. */
    readonly y: number,
  ) {
    const b = OBJ.bowl;
    this.zone = { x0: x - b.halfWidth, y0: y - b.height, x1: x + b.halfWidth, y1: y };
  }

  get filled(): boolean {
    return this.active && this.fill >= OBJ.bowl.fillFrames;
  }

  /** Devuelve true si se activó en este paso. */
  check(prevX: number, prevY: number, p: Readonly<PlayerBody>): boolean {
    if (this.active || p.dead) return false;
    const halfH = p.heightRadius - OBJ.touchHeightInset;
    if (!sweptOverlaps(prevX, prevY, p.x, p.y, OBJ.touchHalfWidth, halfH, this.zone)) return false;
    this.active = true;
    this.fill = 0;
    return true;
  }

  step(): void {
    if (this.active && this.fill < OBJ.bowl.fillFrames) this.fill++;
  }
}
