import type { Dir } from '../physics/collision/types';
import type { PlayerBody } from '../physics/player/PlayerBody';
import { standingOn, type Box } from './geometry';
import { OBJ } from './objectConstants';
import type { Solid } from './ObjectCollisionMap';

export type PlankState = 'still' | 'shaking' | 'falling' | 'gone';

/** Un tablón del puente: se puede pisar desde arriba hasta que se cae. */
export class Plank implements Solid {
  bounds: Box;
  state: PlankState = 'still';
  /** Cuánto cede hacia abajo (px) y cuánto cayó. */
  sag = 0;
  fall = 0;
  private vy = 0;
  timer = 0;

  constructor(
    readonly x: number,
    readonly y: number,
    readonly width: number,
  ) {
    this.bounds = this.boxAt();
  }

  boxAt(): Box {
    const top = this.y + Math.round(this.sag + this.fall);
    return { x0: this.x, y0: top, x1: this.x + this.width, y1: top + OBJ.bridge.thickness };
  }

  solidAt(_x: number, _y: number, dir: Dir): boolean {
    return dir === 'down' && (this.state === 'still' || this.state === 'shaking');
  }

  /** Temblequeo mientras está por caerse (para el dibujo): −1, 0 o 1 px. */
  get shake(): number {
    return this.state === 'shaking' ? ((this.timer >> 1) % 3) - 1 : 0;
  }

  /** Avanza el tablón; devuelve true si justo empezó a caer. */
  step(stoodOn: boolean, sagTarget: number): boolean {
    const B = OBJ.bridge;
    let dropped = false;
    if (this.state === 'still' && stoodOn) {
      this.state = 'shaking';
      this.timer = 0;
    }
    if (this.state === 'shaking' && ++this.timer >= B.fallDelay) {
      this.state = 'falling';
      this.timer = 0;
      this.vy = 0;
      dropped = true;
    }
    if (this.state === 'falling') {
      this.vy = Math.min(B.maxFall, this.vy + B.gravity);
      this.fall += this.vy;
      if (++this.timer >= B.fallFrames) {
        this.state = 'gone';
        this.timer = 0;
      }
    } else if (this.state === 'gone') {
      if (++this.timer >= B.respawnFrames) {
        this.state = 'still';
        this.fall = 0;
        this.timer = 0;
      }
    }
    const target = this.state === 'still' || this.state === 'shaking' ? sagTarget : 0;
    this.sag += Math.sign(target - this.sag) * Math.min(B.sagSpeed, Math.abs(target - this.sag));
    this.bounds = this.boxAt();
    return dropped;
  }
}

/**
 * Puente de madera que cede (Barrancas): una fila de tablones atravesables desde abajo. El tablón
 * que se pisa se hunde un poco (y los vecinos menos), tiembla y al rato se cae; vuelve a aparecer
 * después de un tiempo. Lleva a quien esté parado encima mientras cede.
 */
export class Bridge {
  readonly planks: Plank[] = [];

  constructor(
    readonly x: number,
    readonly y: number,
    readonly width: number,
  ) {
    const n = Math.max(1, Math.round(width / OBJ.bridge.plank));
    const w = width / n;
    for (let i = 0; i < n; i++) this.planks.push(new Plank(Math.round(x + i * w), y, Math.round(x + (i + 1) * w) - Math.round(x + i * w)));
  }

  /** Antes de los pasos físicos. Devuelve cuántos tablones empezaron a caer. */
  step(riders: readonly PlayerBody[]): number {
    const B = OBJ.bridge;
    const on = this.planks.map((p) => p.state !== 'falling' && p.state !== 'gone' && riders.some((r) => standingOn(r, p.bounds.x0, p.bounds.x1, p.bounds.y0)));
    let dropped = 0;
    this.planks.forEach((p, i) => {
      const before = p.bounds.y0;
      const near = on[i] ? B.sag : on[i - 1] || on[i + 1] ? B.sag / 2 : 0;
      if (p.step(on[i] ?? false, near)) dropped++;
      const dy = p.bounds.y0 - before;
      if (on[i] && dy !== 0 && p.solidAt(0, 0, 'down')) for (const r of riders) if (standingOn(r, p.bounds.x0, p.bounds.x1, before)) r.y += dy;
    });
    return dropped;
  }
}
