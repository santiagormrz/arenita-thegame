import { OBJ } from './objectConstants';

/** Una burbuja subiendo (adorno: Arenita usa snorkel y no se queda sin aire). */
export interface Bubble {
  x: number;
  y: number;
  big: boolean;
  age: number;
  gone: boolean;
}

/** Burbujero del fondo del río: larga burbujitas y, cada tanto, una grande. Solo adorno. */
export class BubbleVent {
  readonly bubbles: Bubble[] = [];
  private t = 0;

  constructor(
    readonly x: number,
    readonly floorY: number,
    /** Superficie del agua (ahí revientan las burbujas). */
    readonly surfaceY: number,
  ) {}

  step(): void {
    const c = OBJ.bubbles;
    this.t++;
    if (this.t % c.bigEvery === 0) this.spawn(true);
    else if (this.t % c.smallEvery === 0) this.spawn(false);
    for (const b of this.bubbles) {
      b.age++;
      b.y -= c.riseSpeed;
      b.x = this.x + Math.sin(b.age * 0.08) * (b.big ? 2 : 3);
      if (b.y <= this.surfaceY) b.gone = true;
    }
    for (let i = this.bubbles.length - 1; i >= 0; i--) if (this.bubbles[i]?.gone) this.bubbles.splice(i, 1);
  }

  private spawn(big: boolean): void {
    this.bubbles.push({ x: this.x, y: this.floorY - 4, big, age: 0, gone: false });
  }
}
