import { box, type Box } from '../../objects/geometry';
import { BossBase, type BossContext, type BossEvent, type HarmBox } from './Boss';
import { BOSS, HARPOON_BOAT as H } from './bossConstants';

/** La arena del jefe: dos muelles con un canal de agua en el medio. */
export interface BoatArena {
  x0: number;
  x1: number;
  /** Piso de los muelles. */
  floor: number;
  /** Superficie del agua del canal. */
  surface: number;
}

export type BoatMode = 'cruise' | 'aim' | 'shoot' | 'recoil';
export type HarpoonState = 'none' | 'fly' | 'stuck' | 'back';

/** Cuánto sube por frame la lancha al salir del agua, y desde qué profundidad. */
const RISE_SPEED = 0.5;
const RISE_DEPTH = 40;
/** Al hundirse, después de esto empieza a bajar, a esta velocidad. */
const SINK_DELAY = 50;
const SINK_SPEED = 0.25;
/** La Aspiradora se va volando: velocidad hacia arriba y hacia el costado. */
const FLY_UP = 1.6;
const FLY_SIDE = 0.8;

/**
 * La Aspiradora en lancha con arpón. Sale del agua en el medio del canal; en la pelea va de
 * un lado al otro del canal, apunta (aviso) y dispara un arpón a la altura de quien está parada
 * en el muelle: hay que saltarlo. El arpón se clava en la pared y vuelve. Al cruzar hacia el
 * muelle de Arenita queda a tiro: un salto sobre La Aspiradora es un golpe. Con poca vida va
 * más rápido, avisa menos y tira dos arpones seguidos.
 */
export class HarpoonBoat extends BossBase {
  mode: BoatMode = 'cruise';
  /** Frames en el modo actual. */
  modeTime = 0;
  /** Hacia dónde navega. */
  targetX = 0;
  /** Hacia dónde apunta o dispara. */
  aimDir: 1 | -1 = -1;
  /** Arpón: estado, punta y hacia dónde vuela. */
  harpoon: HarpoonState = 'none';
  hx = 0;
  hy = 0;
  hdir: 1 | -1 = -1;
  private harpoonTime = 0;
  private shotsLeft = 0;
  /** Arpones tirados en esta tanda. */
  private volley = 0;
  private recoilDir: 1 | -1 = 1;
  /** Hundimiento del casco (px, 0 = flotando) y cuánto subió La Aspiradora al escapar. */
  sink = 0;
  pilotLift = 0;
  pilotDrift = 0;

  constructor(readonly arena: BoatArena) {
    super('harpoonBoat');
    this.reset();
  }

  /** Límites del canal para el centro de la lancha. */
  get minX(): number {
    return this.arena.x0 + H.pierWidth + H.hullHalfWidth + 4;
  }

  get maxX(): number {
    return this.arena.x1 - H.pierWidth - H.hullHalfWidth - 4;
  }

  /** Línea de flotación (y de la superficie más balanceo y hundimiento). */
  get waterline(): number {
    return this.y + this.sink;
  }

  get bob(): number {
    return Math.round(Math.sin((this.t * Math.PI * 2) / H.bobPeriod) * H.bobAmplitude);
  }

  /** Tope del casco (donde va sentada La Aspiradora). */
  get deckY(): number {
    return this.waterline + H.draft - H.hullHeight + this.bob;
  }

  /** Centro de La Aspiradora. */
  override get pilotX(): number {
    return this.x + this.pilotDrift;
  }

  override get pilotY(): number {
    return this.deckY - H.pilotHalfHeight - this.pilotLift;
  }

  /** Avisa que va a disparar (para que titile el cañón). */
  get aiming(): boolean {
    return this.engaged && this.mode === 'aim';
  }

  reset(): void {
    this.resetBase();
    this.x = (this.arena.x0 + this.arena.x1) / 2;
    this.y = this.arena.surface;
    this.sink = RISE_DEPTH;
    this.pilotLift = 0;
    this.pilotDrift = 0;
    this.facing = -1;
    this.mode = 'cruise';
    this.modeTime = 0;
    this.targetX = this.x;
    this.harpoon = 'none';
    this.shotsLeft = 0;
  }

  weakBox(): Box | null {
    if (!this.engaged) return null;
    return box(this.pilotX, this.pilotY, H.pilotHalfWidth, H.pilotHalfHeight);
  }

  harmBoxes(): HarmBox[] {
    if (!this.engaged) return [];
    const hullTop = this.deckY;
    const bottom = this.waterline + H.draft;
    const out: HarmBox[] = [{ box: { x0: this.x - H.hullHalfWidth, y0: hullTop, x1: this.x + H.hullHalfWidth, y1: bottom }, fromX: this.x, hull: true }];
    if (this.harpoon === 'fly') out.push({ box: box(this.hx, this.hy, H.harpoonHalfWidth, H.harpoonHalfHeight), fromX: this.hx - this.hdir * 8 });
    return out;
  }

  protected stepIntro(): boolean {
    this.sink = Math.max(0, this.sink - RISE_SPEED);
    return this.sink === 0;
  }

  protected idle(): void {}

  protected override onFight(): void {
    this.setMode('cruise');
    // Lo primero es alejarse de Arenita (se decide en el primer paso, cuando se sabe dónde está).
    this.targetX = Number.NaN;
  }

  protected override onHit(fromX: number): void {
    this.recoilDir = fromX < this.x ? 1 : -1;
    this.setMode('recoil');
  }

  protected override onDefeat(): void {
    this.harpoon = 'none';
  }

  private setMode(m: BoatMode): void {
    this.mode = m;
    this.modeTime = 0;
  }

  /** El lado del canal más lejos de Arenita. */
  private farSide(targetX: number): number {
    return Math.abs(targetX - this.minX) > Math.abs(targetX - this.maxX) ? this.minX : this.maxX;
  }

  protected act(ctx: BossContext, out: BossEvent[]): void {
    this.modeTime++;
    this.stepHarpoon(out);
    switch (this.mode) {
      case 'recoil': {
        const left = 1 - this.modeTime / H.recoilFrames;
        this.x = clamp(this.x + this.recoilDir * H.recoilSpeed * Math.max(0, left), this.minX, this.maxX);
        if (this.modeTime >= H.recoilFrames) {
          // Después del golpe se aleja hacia el lado contrario a Arenita.
          this.targetX = this.farSide(ctx.target.x);
          this.setMode('cruise');
        }
        break;
      }
      case 'cruise': {
        if (Number.isNaN(this.targetX)) this.targetX = this.farSide(ctx.target.x);
        const speed = this.scaled(H.cruiseSpeed, H.cruiseSpeedMax);
        const dx = this.targetX - this.x;
        if (Math.abs(dx) <= speed) {
          this.x = this.targetX;
          this.aimDir = ctx.target.x < this.x ? -1 : 1;
          this.facing = this.aimDir;
          this.shotsLeft = this.hp <= H.doubleShotHp ? 2 : 1;
          this.volley = 0;
          this.setMode('aim');
        } else {
          this.x += Math.sign(dx) * speed;
          this.facing = dx < 0 ? -1 : 1;
        }
        break;
      }
      case 'aim': {
        // Sigue apuntando a Arenita durante el aviso.
        this.aimDir = ctx.target.x < this.x ? -1 : 1;
        this.facing = this.aimDir;
        const wait = this.volley > 0 ? H.secondShotDelay : this.scaled(H.aimFrames, H.aimFramesMin);
        if (this.modeTime >= wait) this.fire(out);
        break;
      }
      case 'shoot':
        if (this.harpoon === 'none') {
          this.shotsLeft--;
          if (this.shotsLeft > 0) this.setMode('aim');
          else {
            // Cruza al otro lado del canal (ahí queda a tiro).
            this.targetX = this.x - this.minX < this.maxX - this.x ? this.maxX : this.minX;
            this.setMode('cruise');
          }
        }
        break;
    }
  }

  private fire(out: BossEvent[]): void {
    this.hdir = this.aimDir;
    this.hx = this.x + this.hdir * H.hullHalfWidth;
    this.hy = this.arena.floor - H.harpoonHeight;
    this.harpoon = 'fly';
    this.harpoonTime = 1;
    this.volley++;
    out.push({ type: 'fire', x: this.hx, y: this.hy });
    this.setMode('shoot');
  }

  private stepHarpoon(out: BossEvent[]): void {
    if (this.harpoon === 'none') return;
    this.harpoonTime++;
    const wallL = this.arena.x0 + BOSS.wallMargin;
    const wallR = this.arena.x1 - BOSS.wallMargin;
    switch (this.harpoon) {
      case 'fly':
        this.hx += this.hdir * this.scaled(H.harpoonSpeed, H.harpoonSpeedMax);
        if (this.hx <= wallL || this.hx >= wallR) {
          this.hx = clamp(this.hx, wallL, wallR);
          this.harpoon = 'stuck';
          this.harpoonTime = 0;
          out.push({ type: 'stuck', x: this.hx, y: this.hy });
        }
        break;
      case 'stuck':
        if (this.harpoonTime >= H.harpoonStuckFrames) {
          this.harpoon = 'back';
          this.harpoonTime = 0;
        }
        break;
      case 'back': {
        const home = this.x + this.hdir * H.hullHalfWidth;
        const dx = home - this.hx;
        if (Math.abs(dx) <= H.harpoonReturnSpeed) {
          this.harpoon = 'none';
        } else this.hx += Math.sign(dx) * H.harpoonReturnSpeed;
        break;
      }
    }
  }

  protected stepDefeated(): void {
    if (this.phaseTime > SINK_DELAY) this.sink += SINK_SPEED;
  }

  protected stepEscape(): void {
    this.sink += SINK_SPEED;
    this.pilotLift += FLY_UP;
    this.pilotDrift += FLY_SIDE;
  }

  protected blastPoint(): { x: number; y: number } {
    // Recorre el casco de forma pareja (sin azar: todo es reproducible).
    const k = Math.floor(this.phaseTime / BOSS.blastEvery);
    const fx = ((k * 37) % 9) / 8 - 0.5;
    const fy = ((k * 23) % 5) / 4;
    return { x: this.x + fx * H.hullHalfWidth * 2, y: this.deckY - fy * H.pilotHalfHeight * 2 };
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return Math.max(lo, Math.min(hi, v));
}
