import type { PlayerBody } from '../physics/player/PlayerBody';
import { pushPlayer } from '../physics/player/playerPhysics';
import { OBJ } from './objectConstants';

export type DogState = 'sleep' | 'alert';

/**
 * Perro del vecino detrás de la reja (de x0 a x1, piso en `floor`): duerme hasta que Arenita se
 * acerca; entonces corre a la par de ella ladrando y, si la alcanza, la empuja con la pata entre
 * los barrotes (no lastima ni se le puede pegar). Pasando a toda velocidad no la alcanza.
 * Obstáculo, no enemigo.
 */
export class FenceDog {
  state: DogState = 'sleep';
  x: number;
  facing: 1 | -1 = 1;
  /** Frames desde el último ladrido/empujón (dibujo). */
  barkTime = 999;
  t = 0;
  private cooldown = 0;

  constructor(
    readonly x0: number,
    readonly x1: number,
    readonly floor: number,
  ) {
    this.x = (x0 + x1) / 2;
  }

  /** Mira a Arenita y corre a la par (después de su paso físico). Devuelve 'bark' al despertarse. */
  track(p: PlayerBody): 'bark' | null {
    const k = OBJ.dog;
    this.t++;
    this.barkTime++;
    if (this.cooldown > 0) this.cooldown--;
    const near = p.x > this.x0 - k.wake && p.x < this.x1 + k.wake && Math.abs(p.y - this.floor) < k.wakeHeight && !p.dead;
    if (!near) {
      this.state = 'sleep';
      return null;
    }
    const woke = this.state === 'sleep';
    this.state = 'alert';
    const goal = Math.max(this.x0 + 8, Math.min(this.x1 - 8, p.x));
    const d = goal - this.x;
    if (Math.abs(d) > 0.5) this.facing = d > 0 ? 1 : -1;
    this.x += Math.max(-k.speed, Math.min(k.speed, d));
    if (woke) {
      this.barkTime = 0;
      return 'bark';
    }
    return null;
  }

  /** Si la alcanza en el piso junto a la reja, la empuja hacia atrás. */
  interact(p: PlayerBody): boolean {
    const k = OBJ.dog;
    if (this.state !== 'alert' || this.cooldown > 0 || !p.grounded || p.dead || Math.abs(p.gsp) >= k.outrun) return false;
    if (Math.abs(p.x - this.x) > k.reach || Math.abs(p.y + p.heightRadius - this.floor) > 6) return false;
    // Para atrás de hacia donde iba.
    const dir = p.gsp !== 0 ? -Math.sign(p.gsp) : -p.facing;
    pushPlayer(p, dir * k.push, k.pushLock);
    this.cooldown = k.cooldown;
    this.barkTime = 0;
    return true;
  }

  reset(): void {
    this.state = 'sleep';
    this.x = (this.x0 + this.x1) / 2;
    this.cooldown = 0;
    this.barkTime = 999;
  }
}
