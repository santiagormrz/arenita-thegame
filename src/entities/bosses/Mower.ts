import { box, type Box } from '../../objects/geometry';
import { BossBase, type BossContext, type BossEvent, type HarmBox } from './Boss';
import { BOSS, MOWER as M } from './bossConstants';

/**
 * La arena de la cortadora: abajo a la izquierda un llano, después una pendiente que sube hasta
 * un llano arriba a la derecha (donde estaciona la cortadora).
 */
export interface SlopeArena {
  x0: number;
  x1: number;
  /** Piso del llano de abajo. */
  floor: number;
  /** Cuánto más alto está el llano de arriba. */
  rise: number;
}

/** Altura del piso de la arena en x (el nivel tiene que tener el mismo perfil). */
export function slopeFloor(a: SlopeArena, x: number): number {
  const s0 = a.x0 + M.flatBottom;
  const s1 = a.x1 - M.flatTop;
  const t = Math.max(0, Math.min(1, (x - s0) / (s1 - s0)));
  return a.floor - a.rise * t;
}

export type MowerMode = 'rev' | 'charge' | 'crash' | 'climb';

/** Un terrón de pasto con piedritas que escupe la cortadora. */
export interface Clump {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

/** La Aspiradora se va volando: velocidad hacia arriba y hacia el costado. */
const FLY_UP = 1.6;
const FLY_SIDE = 0.8;

/**
 * La Aspiradora en una cortadora de pasto gigante (jefe de Barrancas). Estaciona arriba de la
 * pendiente, acelera el motor (aviso: tiembla y echa humo) y baja a toda velocidad con las
 * cuchillas adelante: hay que saltarla. Al llegar abajo se estrola contra el borde y queda
 * mareada: ahí La Aspiradora queda a tiro. Después sube marcha atrás. Con menos vida baja más
 * rápido, avisa menos y, al subir, escupe terrones.
 */
export class Mower extends BossBase {
  mode: MowerMode = 'rev';
  modeTime = 0;
  /** Velocidad horizontal (negativa = bajando hacia la izquierda). */
  vx = 0;
  clumps: Clump[] = [];
  private clumpTimer = 0;
  pilotLift = 0;
  pilotDrift = 0;

  constructor(readonly arena: SlopeArena) {
    super('mower');
    this.reset();
  }

  /** Donde estaciona arriba y donde se estrola abajo. */
  get parkX(): number {
    return this.arena.x1 - M.flatTop / 2;
  }

  get crashX(): number {
    return this.arena.x0 + BOSS.wallMargin + M.bodyHalfWidth;
  }

  /** Piso bajo la cortadora (su base). */
  get floorY(): number {
    return slopeFloor(this.arena, this.x);
  }

  /** Ángulo de la pendiente bajo la cortadora (grados, positivo = sube hacia la derecha). */
  get slopeAngle(): number {
    const a = slopeFloor(this.arena, this.x - M.bodyHalfWidth);
    const b = slopeFloor(this.arena, this.x + M.bodyHalfWidth);
    return (Math.atan2(a - b, M.bodyHalfWidth * 2) * 180) / Math.PI;
  }

  /** Temblequeo mientras acelera el motor (para el dibujo). */
  get revving(): boolean {
    return this.engaged && this.mode === 'rev';
  }

  override get pilotX(): number {
    return this.x + M.pilotOffsetX + this.pilotDrift;
  }

  override get pilotY(): number {
    return this.floorY - M.bodyHeight - M.pilotHalfHeight + 4 - this.pilotLift;
  }

  reset(): void {
    this.resetBase();
    this.x = this.arena.x1 + M.bodyHalfWidth + 40;
    this.y = this.floorY;
    this.vx = 0;
    this.facing = -1;
    this.mode = 'rev';
    this.modeTime = 0;
    this.clumps = [];
    this.clumpTimer = 0;
    this.pilotLift = 0;
    this.pilotDrift = 0;
  }

  weakBox(): Box | null {
    if (!this.engaged) return null;
    return box(this.pilotX, this.pilotY, M.pilotHalfWidth, M.pilotHalfHeight);
  }

  harmBoxes(): HarmBox[] {
    if (!this.engaged) return [];
    const top = this.floorY - M.bodyHeight;
    const out: HarmBox[] = [
      { box: { x0: this.x - M.bodyHalfWidth, y0: top, x1: this.x + M.bodyHalfWidth, y1: this.floorY }, fromX: this.x, hull: true, safe: this.mode === 'crash' },
    ];
    for (const c of this.clumps) out.push({ box: box(c.x, c.y, M.clumpHalfSize, M.clumpHalfSize), fromX: c.x - Math.sign(c.vx) * 8 });
    return out;
  }

  protected stepIntro(): boolean {
    this.x = Math.max(this.parkX, this.x - M.introSpeed);
    this.y = this.floorY;
    return this.x === this.parkX;
  }

  protected idle(): void {}

  protected override onFight(): void {
    this.setMode('rev');
  }

  protected override onHit(): void {
    // Un golpe por choque: después del golpe arranca a subir.
    if (this.mode === 'crash') this.setMode('climb');
  }

  protected override onDefeat(): void {
    this.clumps = [];
    this.vx = 0;
  }

  private setMode(m: MowerMode): void {
    this.mode = m;
    this.modeTime = 0;
  }

  protected act(ctx: BossContext, out: BossEvent[]): void {
    this.modeTime++;
    this.stepClumps(out);
    switch (this.mode) {
      case 'rev':
        this.vx = 0;
        if (this.modeTime >= this.scaled(M.revFrames, M.revFramesMin)) {
          this.setMode('charge');
          out.push({ type: 'fire', x: this.x - M.bodyHalfWidth, y: this.floorY });
        }
        break;
      case 'charge': {
        const max = this.scaled(M.chargeSpeed, M.chargeSpeedMax);
        this.vx = Math.max(-max, this.vx - M.chargeAccel);
        this.x += this.vx;
        if (this.x <= this.crashX) {
          this.x = this.crashX;
          this.vx = 0;
          this.setMode('crash');
          out.push({ type: 'stuck', x: this.x - M.bodyHalfWidth, y: this.floorY - M.bodyHeight / 2 });
        }
        break;
      }
      case 'crash':
        // Rebota un poquito contra el borde y queda mareada.
        if (this.modeTime < M.crashBounceFrames) this.x += M.crashBounce * (1 - this.modeTime / M.crashBounceFrames);
        if (this.modeTime >= this.scaled(M.crashFrames, M.crashFramesMin)) this.setMode('climb');
        break;
      case 'climb': {
        this.vx = this.scaled(M.climbSpeed, M.climbSpeedMax);
        this.x = Math.min(this.parkX, this.x + this.vx);
        if (this.hp <= M.clumpHp && ++this.clumpTimer >= M.clumpEvery) {
          this.clumpTimer = 0;
          this.spit(ctx, out);
        }
        if (this.x >= this.parkX) {
          this.vx = 0;
          this.clumpTimer = 0;
          this.setMode('rev');
        }
        break;
      }
    }
    this.y = this.floorY;
  }

  /** Escupe un terrón hacia Arenita (en arco). */
  private spit(ctx: BossContext, out: BossEvent[]): void {
    const x = this.x - M.bodyHalfWidth;
    const y = this.floorY - M.bodyHeight;
    const dx = ctx.target.x - x;
    // Tiempo de vuelo fijo: la velocidad horizontal alcanza a Arenita (con un tope).
    const t = M.clumpFlight;
    const vx = Math.max(-M.clumpMaxVx, Math.min(M.clumpMaxVx, dx / t));
    this.clumps.push({ x, y, vx, vy: M.clumpVy });
    out.push({ type: 'fire', x, y });
  }

  private stepClumps(out: BossEvent[]): void {
    for (const c of this.clumps) {
      c.vy += M.clumpGravity;
      c.x += c.vx;
      c.y += c.vy;
    }
    const landed = this.clumps.filter((c) => c.vy > 0 && c.y + M.clumpHalfSize >= slopeFloor(this.arena, c.x));
    for (const c of landed) out.push({ type: 'blast', x: c.x, y: c.y });
    this.clumps = this.clumps.filter((c) => !landed.includes(c));
  }

  protected stepDefeated(): void {
    this.vx = 0;
  }

  protected stepEscape(): void {
    this.pilotLift += FLY_UP;
    this.pilotDrift += FLY_SIDE;
  }

  protected blastPoint(): { x: number; y: number } {
    const k = Math.floor(this.phaseTime / BOSS.blastEvery);
    const fx = ((k * 37) % 9) / 8 - 0.5;
    const fy = ((k * 23) % 5) / 4;
    return { x: this.x + fx * M.bodyHalfWidth * 2, y: this.floorY - fy * M.bodyHeight };
  }
}
