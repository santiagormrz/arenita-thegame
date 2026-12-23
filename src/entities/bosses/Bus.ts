import { box, type Box } from '../../objects/geometry';
import { BossBase, type BossContext, type BossEvent, type HarmBox } from './Boss';
import { BOSS, BUS as B } from './bossConstants';

/** La arena del colectivo: una cuadra plana, un ancho de pantalla. */
export interface StreetArena {
  x0: number;
  x1: number;
  floor: number;
}

export type BusMode = 'park' | 'honk' | 'charge' | 'brake';

/** Un cono que tira La Aspiradora (en arco). */
export interface Cone {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/**
 * La Aspiradora en un colectivo blindado (jefe del Centro). Estaciona en una punta de la cuadra
 * mirando al centro; La Aspiradora sale por la escotilla del techo (atrás) y tira conos en arco:
 * ahí se le pega (saltando sobre el techo se rebota). Después se mete, bocinazo y faros (aviso), y
 * el colectivo embiste hasta la otra punta: hay que saltarlo. Frena, da la vuelta y repite.
 */
export class Bus extends BossBase {
  mode: BusMode = 'park';
  modeTime = 0;
  vx = 0;
  cones: Cone[] = [];
  /** Cuánto asomó La Aspiradora (0 adentro, 1 afuera). */
  hatch = 0;
  pilotLift = 0;
  private hitThisPark = false;

  constructor(readonly arena: StreetArena) {
    super('bus');
    this.reset();
  }

  /** Donde estaciona en cada punta (mirando al centro). */
  parkX(side: 1 | -1): number {
    return side > 0 ? this.arena.x1 - BOSS.wallMargin - B.bodyHalfWidth - 6 : this.arena.x0 + BOSS.wallMargin + B.bodyHalfWidth + 6;
  }

  /** La cola (de donde asoma La Aspiradora): del lado contrario adonde mira. */
  get rear(): number {
    return this.x - this.facing * B.bodyHalfWidth;
  }

  get honking(): boolean {
    return this.engaged && this.mode === 'honk';
  }

  get roof(): number {
    return this.arena.floor - B.bodyHeight;
  }

  override get pilotX(): number {
    return this.rear + this.facing * B.pilotFromRear;
  }

  override get pilotY(): number {
    return this.roof - (B.pilotHalfHeight + B.pilotPop) * this.hatch + 2 - this.pilotLift;
  }

  reset(): void {
    this.resetBase();
    this.x = this.arena.x1 + B.bodyHalfWidth + 40;
    this.y = this.arena.floor;
    this.facing = -1;
    this.vx = 0;
    this.mode = 'park';
    this.modeTime = 0;
    this.cones = [];
    this.hatch = 0;
    this.pilotLift = 0;
    this.hitThisPark = false;
  }

  weakBox(): Box | null {
    if (!this.engaged || this.mode !== 'park' || this.hatch < 0.5 || this.hitThisPark) return null;
    return box(this.pilotX, this.pilotY, B.pilotHalfWidth, B.pilotHalfHeight);
  }

  harmBoxes(): HarmBox[] {
    if (!this.engaged) return [];
    const f = this.arena.floor;
    const out: HarmBox[] = [{ box: { x0: this.x - B.bodyHalfWidth, y0: this.roof, x1: this.x + B.bodyHalfWidth, y1: f }, fromX: this.x, hull: true }];
    for (const c of this.cones) out.push({ box: box(c.x, c.y, B.coneHalfSize, B.coneHalfSize), fromX: c.x - Math.sign(c.vx) * 8 });
    return out;
  }

  protected stepIntro(): boolean {
    const park = this.parkX(1);
    this.x = Math.max(park, this.x - B.introSpeed);
    return this.x === park;
  }

  protected idle(): void {}

  protected override onFight(): void {
    this.setMode('park');
  }

  protected override onHit(): void {
    // Un golpe por parada: se mete y arranca antes.
    this.hitThisPark = true;
    if (this.mode === 'park') this.modeTime = Math.max(this.modeTime, this.scaled(B.parkFrames, B.parkFramesMin) - 20);
  }

  protected override onDefeat(): void {
    this.cones = [];
    this.vx = 0;
  }

  private setMode(m: BusMode): void {
    this.mode = m;
    this.modeTime = 0;
  }

  protected act(ctx: BossContext, out: BossEvent[]): void {
    this.modeTime++;
    this.stepCones();
    switch (this.mode) {
      case 'park': {
        const parkFrames = this.scaled(B.parkFrames, B.parkFramesMin);
        const up = this.modeTime >= B.hatchDelay && this.modeTime < parkFrames - B.hatchRise && !this.hitThisPark;
        this.hatch = Math.max(0, Math.min(1, this.hatch + (up ? 1 : -1) / B.hatchRise));
        const every = Math.round(this.scaled(B.throwEvery, B.throwEveryMin));
        if (up && this.hatch >= 1 && (this.modeTime - B.hatchDelay - B.hatchRise) % every === every - 1) this.throwCone(ctx, out);
        if (this.modeTime >= parkFrames && this.hatch === 0) this.setMode('honk');
        break;
      }
      case 'honk':
        if (this.modeTime >= this.scaled(B.honkFrames, B.honkFramesMin)) {
          this.setMode('charge');
          out.push({ type: 'fire', x: this.x + this.facing * B.bodyHalfWidth, y: this.arena.floor - 10 });
        }
        break;
      case 'charge': {
        const max = this.scaled(B.chargeSpeed, B.chargeSpeedMax);
        this.vx = Math.max(-max, Math.min(max, this.vx + this.facing * B.chargeAccel));
        this.x += this.vx;
        const end = this.parkX(this.facing > 0 ? 1 : -1);
        if ((this.x - end) * this.facing >= 0) {
          this.x = end;
          this.setMode('brake');
          out.push({ type: 'stuck', x: this.x + this.facing * B.bodyHalfWidth, y: this.arena.floor - 6 });
        }
        break;
      }
      case 'brake':
        this.vx = 0;
        if (this.modeTime >= B.brakeFrames) {
          this.facing = this.facing > 0 ? -1 : 1;
          this.hitThisPark = false;
          this.setMode('park');
        }
        break;
    }
    this.y = this.arena.floor;
  }

  /** Tira un cono en arco hacia donde está Arenita. */
  private throwCone(ctx: BossContext, out: BossEvent[]): void {
    const x = this.pilotX;
    const y = this.pilotY - 6;
    const air = (2 * -B.coneVy) / B.coneGravity;
    const vx = Math.max(-4, Math.min(4, (ctx.target.x - x) / air));
    this.cones.push({ x, y, vx, vy: B.coneVy });
    out.push({ type: 'fire', x, y });
  }

  private stepCones(): void {
    const f = this.arena.floor - B.coneHalfSize;
    for (const c of this.cones) {
      c.x += c.vx;
      c.vy += B.coneGravity;
      c.y += c.vy;
    }
    // Al tocar el piso el cono rebota una vez y queda; se borra al rato (o al salir).
    this.cones = this.cones.filter((c) => c.y < f + 2 && c.x > this.arena.x0 - 20 && c.x < this.arena.x1 + 20);
  }

  protected stepDefeated(): void {
    this.stepCones();
    this.hatch = Math.max(0, this.hatch - 0.05);
  }

  protected stepEscape(): void {
    // La Aspiradora sale volando por la escotilla; el colectivo se va despacito.
    this.hatch = 1;
    this.pilotLift += 1.6;
    this.x += this.facing * 1.2;
  }

  protected blastPoint(): { x: number; y: number } {
    const k = Math.floor(this.phaseTime / BOSS.blastEvery);
    const fx = ((k * 37) % 9) / 8 - 0.5;
    const fy = ((k * 23) % 5) / 4;
    return { x: this.x + fx * B.bodyHalfWidth * 2, y: this.arena.floor - fy * B.bodyHeight };
  }
}
