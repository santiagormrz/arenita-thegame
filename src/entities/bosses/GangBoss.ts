import { box, type Box } from '../../objects/geometry';
import { BossBase, type BossContext, type BossEvent, type HarmBox } from './Boss';
import { BOSS, GANG as G } from './bossConstants';

/** La arena de los techos: un tramo plano con el tanque de agua en el medio. */
export interface TankArena {
  x0: number;
  x1: number;
  floor: number;
}

export type GangMode = 'perch' | 'crouch' | 'leap' | 'reland' | 'dizzy' | 'recover' | 'return' | 'climb';

/** Una teja que sale despedida por el piso al caer El Jefe. */
export interface Tile {
  x: number;
  y: number;
  vx: number;
}

/**
 * El Jefe de la banda (jefe de Techos). Espera arriba del tanque de agua, se agazapa (aviso) y se
 * tira en arco hasta donde está Arenita. Al caer queda mareado: ahí se le pega. Después corre al
 * tanque y trepa. Con rabia salta dos veces seguidas, y con poca vida, al caer hace volar tejas
 * por el piso (hay que saltarlas). En el aire es un cuerpo: atacando se rebota.
 */
export class GangBoss extends BossBase {
  mode: GangMode = 'perch';
  modeTime = 0;
  vx = 0;
  vy = 0;
  tiles: Tile[] = [];
  private leapsLeft = 0;
  /** Dónde cae el salto en curso. */
  private leapX = 0;

  constructor(readonly arena: TankArena) {
    super('gang');
    this.reset();
  }

  get tankX(): number {
    return (this.arena.x0 + this.arena.x1) / 2;
  }

  /** Y de la tapa del tanque (donde se para). */
  get tankTop(): number {
    return this.arena.floor - G.tankHeight;
  }

  /** Centro del cuerpo parado en `floorY`. */
  private standY(floorY: number): number {
    return floorY - G.halfHeight;
  }

  get grounded(): boolean {
    return this.mode !== 'leap' && this.mode !== 'climb' && this.y >= this.standY(this.arena.floor) - 0.5;
  }

  override get pilotX(): number {
    return this.x;
  }

  override get pilotY(): number {
    return this.y;
  }

  reset(): void {
    this.resetBase();
    this.x = this.arena.x1 + 40;
    this.y = this.standY(this.arena.floor);
    this.vx = this.vy = 0;
    this.facing = -1;
    this.mode = 'return';
    this.modeTime = 0;
    this.tiles = [];
    this.leapsLeft = 0;
  }

  weakBox(): Box | null {
    if (!this.engaged || this.mode !== 'dizzy') return null;
    return box(this.x, this.y, G.halfWidth, G.halfHeight);
  }

  harmBoxes(): HarmBox[] {
    if (!this.engaged) return [];
    const out: HarmBox[] = [];
    if (this.mode !== 'dizzy' && this.mode !== 'recover') out.push({ box: box(this.x, this.y, G.halfWidth, G.halfHeight), fromX: this.x, hull: true });
    for (const t of this.tiles) out.push({ box: box(t.x, t.y, G.tileHalfSize, G.tileHalfSize), fromX: t.x - Math.sign(t.vx) * 8 });
    return out;
  }

  /** Entra corriendo y trepa al tanque. */
  protected stepIntro(): boolean {
    return this.goToTank();
  }

  protected idle(): void {
    this.facing = -1;
    this.mode = 'perch';
  }

  protected override onFight(): void {
    this.setMode('perch');
  }

  protected override onHit(): void {
    this.setMode('recover');
  }

  protected override onDefeat(): void {
    this.tiles = [];
    this.vx = this.vy = 0;
    this.y = this.standY(this.arena.floor);
  }

  private setMode(m: GangMode): void {
    this.mode = m;
    this.modeTime = 0;
  }

  /** Corre hasta el tanque y trepa. Devuelve true al llegar arriba. */
  private goToTank(): boolean {
    if (Math.abs(this.x - this.tankX) > G.runSpeed) {
      this.facing = this.tankX < this.x ? -1 : 1;
      this.x += this.facing * G.runSpeed;
      this.y = this.standY(this.arena.floor);
      this.mode = 'return';
      return false;
    }
    this.x = this.tankX;
    this.mode = 'climb';
    this.y = Math.max(this.standY(this.tankTop), this.y - G.climbSpeed);
    return this.y === this.standY(this.tankTop);
  }

  protected act(ctx: BossContext, out: BossEvent[]): void {
    this.modeTime++;
    this.stepTiles();
    switch (this.mode) {
      case 'perch':
        this.facing = ctx.target.x < this.x ? -1 : 1;
        if (this.modeTime >= this.scaled(G.perchFrames, G.perchFramesMin)) {
          this.leapsLeft = this.rage >= G.rageLeaps ? 2 : 1;
          this.setMode('crouch');
        }
        break;
      case 'crouch':
        this.facing = ctx.target.x < this.x ? -1 : 1;
        if (this.modeTime >= this.scaled(G.crouchFrames, G.crouchFramesMin)) this.leap(ctx, out);
        break;
      case 'leap':
        this.vy += G.leapGravity;
        this.x += this.vx;
        this.y += this.vy;
        this.x = Math.max(this.arena.x0 + BOSS.wallMargin + G.halfWidth, Math.min(this.arena.x1 - BOSS.wallMargin - G.halfWidth, this.x));
        if (this.vy > 0 && this.y >= this.standY(this.arena.floor)) this.land(out);
        break;
      case 'reland':
        if (this.modeTime >= G.relandFrames) this.leap(ctx, out);
        break;
      case 'dizzy':
        if (this.modeTime >= this.scaled(G.dizzyFrames, G.dizzyFramesMin)) this.setMode('return');
        break;
      case 'recover':
        if (this.modeTime >= G.recoverFrames) this.setMode('return');
        break;
      case 'return':
      case 'climb':
        if (this.goToTank()) this.setMode('perch');
        break;
    }
  }

  /** Se tira en arco hasta la x de Arenita, en `leapFrames`. */
  private leap(ctx: BossContext, out: BossEvent[]): void {
    const t = G.leapFrames;
    const lo = this.arena.x0 + BOSS.wallMargin + G.halfWidth;
    const hi = this.arena.x1 - BOSS.wallMargin - G.halfWidth;
    const tx = Math.max(lo, Math.min(hi, ctx.target.x));
    const dy = this.standY(this.arena.floor) - this.y;
    this.leapX = tx;
    this.vx = (tx - this.x) / t;
    // Llega al piso justo en t pasos (sumando gravedad antes de mover): dy = vy·t + g·t(t+1)/2.
    this.vy = Math.min(-2, (dy - (G.leapGravity * t * (t + 1)) / 2) / t);
    this.facing = this.vx < 0 ? -1 : 1;
    this.leapsLeft--;
    this.setMode('leap');
    out.push({ type: 'fire', x: this.x, y: this.y });
  }

  private land(out: BossEvent[]): void {
    this.y = this.standY(this.arena.floor);
    this.x = this.leapX;
    this.vx = this.vy = 0;
    out.push({ type: 'stuck', x: this.x, y: this.arena.floor });
    if (this.hp <= G.tileHp) for (const dir of [-1, 1]) this.tiles.push({ x: this.x + dir * G.halfWidth, y: this.arena.floor - G.tileHalfSize, vx: dir * G.tileSpeed });
    this.setMode(this.leapsLeft > 0 ? 'reland' : 'dizzy');
  }

  private stepTiles(): void {
    for (const t of this.tiles) t.x += t.vx;
    this.tiles = this.tiles.filter((t) => t.x > this.arena.x0 && t.x < this.arena.x1);
  }

  protected stepDefeated(): void {
    this.vx = 0;
  }

  /** Se va corriendo por los techos (a la derecha). */
  protected stepEscape(): void {
    this.facing = 1;
    this.x += G.escapeSpeed;
    this.y = this.standY(this.arena.floor) - Math.abs(Math.sin(this.phaseTime / 6)) * 10;
  }

  protected blastPoint(): { x: number; y: number } {
    const k = Math.floor(this.phaseTime / BOSS.blastEvery);
    return { x: this.x + (((k * 37) % 9) / 8 - 0.5) * 30, y: this.y - 10 - ((k * 23) % 5) * 3 };
  }
}
