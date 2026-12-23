import type { PlayerBody } from '../physics/player/PlayerBody';
import { box, overlaps, touchBox, type Box } from './geometry';
import { OBJ } from './objectConstants';

/**
 * Hamaca de la plaza: un asiento colgado de cadenas que se hamaca solo un poquito. Saltando
 * se sube (queda `hanging`, sentada); mientras está arriba la hamaca va cada vez más alto. Al
 * saltar sale despedida con la velocidad del asiento (aumentada). (x, top): de donde cuelga.
 */
export class Swing {
  /** Ángulo de las cadenas (radianes, 0 = abajo, positivo = asiento a la derecha) y su velocidad. */
  angle: number = OBJ.swing.idleAmplitude;
  omega = 0;
  rider: PlayerBody | null = null;
  private cooldown = 0;

  constructor(
    readonly x: number,
    readonly top: number,
  ) {}

  get seatX(): number {
    return this.x + Math.sin(this.angle) * OBJ.swing.chain;
  }

  get seatY(): number {
    return this.top + Math.cos(this.angle) * OBJ.swing.chain;
  }

  /** Velocidad del asiento (px/frame). */
  get seatVx(): number {
    return Math.cos(this.angle) * OBJ.swing.chain * this.omega;
  }

  get seatVy(): number {
    return -Math.sin(this.angle) * OBJ.swing.chain * this.omega;
  }

  seatBox(): Box {
    const s = OBJ.swing;
    return box(this.seatX, this.seatY - s.seatHalfHeight, s.seatHalfWidth, s.seatHalfHeight);
  }

  /** Amplitud actual (el ángulo más alto al que llega con la energía que tiene). */
  get amplitude(): number {
    const s = OBJ.swing;
    const w2 = (this.omega * this.omega * s.chain) / (2 * s.gravity);
    return Math.acos(Math.max(-1, Math.min(1, Math.cos(this.angle) - w2)));
  }

  /** Antes de la física: hamaca y lleva a quien esté sentada. */
  step(): void {
    const s = OBJ.swing;
    if (this.cooldown > 0) this.cooldown--;
    const r = this.rider;
    if (r && (!r.hanging || r.dead)) this.release();
    this.omega -= (s.gravity / s.chain) * Math.sin(this.angle);
    // Con alguien arriba se hamaca cada vez más; sola, se calma hasta el vaivén de siempre.
    const amp = this.amplitude;
    if (this.rider && amp < s.maxAmplitude) this.omega += Math.sign(this.omega || 1) * s.pump;
    if (!this.rider && amp > s.idleAmplitude) this.omega *= 0.995;
    if (!this.rider && amp < s.idleAmplitude * 0.9) this.omega += Math.sign(this.omega || 1) * s.pump * 0.5;
    this.angle += this.omega;
    if (this.rider) this.place(this.rider);
  }

  /** Después de la física: si salta contra el asiento libre, se sube. */
  interact(p: PlayerBody): boolean {
    if (this.rider || this.cooldown > 0 || p.dead || p.hurt || p.grounded || p.hanging) return false;
    if (!overlaps(touchBox(p), this.seatBox())) return false;
    this.rider = p;
    p.hanging = true;
    p.jumping = p.rolling = p.sprung = false;
    this.place(p);
    return true;
  }

  private place(p: PlayerBody): void {
    const s = OBJ.swing;
    p.x = this.seatX;
    p.y = this.seatY - p.heightRadius;
    p.hangGrip = null;
    // Al saltar sale con esta velocidad (la física le suma el salto).
    p.xsp = this.seatVx * s.launch;
    p.ysp = this.seatVy * s.launch;
    p.gsp = 0;
    if (Math.abs(p.xsp) > 0.5) p.facing = p.xsp > 0 ? 1 : -1;
  }

  private release(): void {
    this.rider = null;
    this.cooldown = OBJ.swing.cooldown;
  }

  reset(): void {
    this.angle = OBJ.swing.idleAmplitude;
    this.omega = 0;
    this.rider = null;
    this.cooldown = 0;
  }
}
