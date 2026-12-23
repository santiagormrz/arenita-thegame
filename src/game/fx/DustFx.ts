import { DUST } from './fxConstants';

/** Lo que mira el polvo de un personaje (un `PlayerBody` sirve tal cual). */
export interface DustBody {
  x: number;
  y: number;
  ysp: number;
  gsp: number;
  grounded: boolean;
  skidding: boolean;
  spindashing: boolean;
  /** Ángulo del piso en grados (0 = plano). */
  angle: number;
  heightRadius: number;
  facing: 1 | -1;
}

export interface Puff {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
}

/**
 * Nubecitas de polvo bajo los pies: al aterrizar fuerte, al derrapar y al cargar el spin dash.
 * Mira el cuerpo cada paso (después de moverlo) y avanza las nubes. Puro.
 */
export class DustFx {
  readonly puffs: Puff[] = [];
  private wasGrounded = true;
  private fallSpeed = 0;
  private t = 0;

  observe(b: DustBody): void {
    this.t++;
    const onFloor = b.grounded && (b.angle <= DUST.maxFloorAngle || b.angle >= 360 - DUST.maxFloorAngle);
    const feetY = b.y + b.heightRadius;
    if (onFloor && !this.wasGrounded && this.fallSpeed >= DUST.landSpeed) {
      for (let i = 0; i < DUST.landPuffs; i++) {
        const side = i % 2 === 0 ? -1 : 1;
        const k = 1 + Math.floor(i / 2);
        this.add(b.x + side * 3 * k, feetY, side * (0.5 + 0.35 * k), -0.2);
      }
    }
    if (onFloor && b.skidding && this.t % DUST.skidEvery === 0) this.add(b.x - Math.sign(b.gsp) * 6, feetY, -Math.sign(b.gsp) * 0.4, -0.3);
    if (onFloor && b.spindashing && this.t % DUST.spindashEvery === 0) {
      // El polvo sale para atrás de donde mira (el signo de gsp no sirve: está quieta).
      this.add(b.x - b.facing * 12, feetY, -b.facing * (0.8 + (this.t % 2) * 0.5), -0.4);
    }
    this.wasGrounded = b.grounded;
    this.fallSpeed = b.grounded ? 0 : b.ysp;
    this.step();
  }

  private add(x: number, y: number, vx: number, vy: number): void {
    if (this.puffs.length >= DUST.max) this.puffs.shift();
    this.puffs.push({ x, y, vx, vy, age: 0 });
  }

  private step(): void {
    for (const p of this.puffs) {
      p.age++;
      p.x += p.vx;
      p.y += p.vy;
      p.vx *= 0.92;
      p.vy *= 0.92;
    }
    while (this.puffs.length > 0 && (this.puffs[0]?.age ?? 0) >= DUST.life) this.puffs.shift();
  }

  /** Radio (px) y opacidad de una nube según su edad. */
  static look(p: Puff): { radius: number; alpha: number } {
    const k = Math.min(1, p.age / DUST.life);
    return { radius: DUST.startRadius + (DUST.endRadius - DUST.startRadius) * k, alpha: 0.9 * (1 - k * k) };
  }

  clear(): void {
    this.puffs.length = 0;
  }
}
