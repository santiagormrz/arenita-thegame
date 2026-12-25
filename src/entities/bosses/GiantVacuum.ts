import { box, type Box } from '../../objects/geometry';
import { BossBase, type BossContext, type BossEvent, type HarmBox, type Suction } from './Boss';
import { BOSS, FINAL as F } from './bossConstants';

/** El living: un piso plano, un ancho de pantalla. */
export interface LivingArena {
  x0: number;
  x1: number;
  floor: number;
}

export type GiantMode = 'drive' | 'turn' | 'warn' | 'suck' | 'spit' | 'rev' | 'charge' | 'stun' | 'roar' | 'call' | 'jam';

/** Bola de pelusa que rueda por el piso. */
export interface GiantDust {
  x: number;
  vx: number;
  spin: number;
}

/** El Jefe de la banda en la última fase: entra, traba una rueda y se va. */
export interface Helper {
  x: number;
  state: 'off' | 'run' | 'jam' | 'leave';
  dir: 1 | -1;
}

/**
 * La Aspiradora gigante (jefe final): un robot aspiradora enorme con La Aspiradora en la cúpula.
 * Tres fases según la vida:
 * 1. Succión y pelusa: aspira desde una punta (arrastra; el cepillo lastima) y después escupe
 *    pelusa con la cúpula abierta: ahí se le pega.
 * 2. Embestidas: patina en el lugar (aviso), cruza el living a toda velocidad (hay que saltarla) y
 *    se da contra la pared: queda mareada con la cúpula abierta.
 * 3. Todo junto, más rápido. Al empezar, El Jefe de la banda entra y le traba una rueda.
 */
export class GiantVacuum extends BossBase {
  mode: GiantMode = 'drive';
  modeTime = 0;

  override get maxHp(): number {
    return F.hp;
  }
  /** Cúpula: 0 cerrada, 1 abierta. */
  lid = 0;
  balls: GiantDust[] = [];
  helper: Helper = { x: 0, state: 'off', dir: 1 };
  pilotLift = 0;
  /** Gira el cepillo (dibujo). */
  brush = 0;
  private hitThisWindow = false;
  private shots = 0;
  private helped = false;

  constructor(readonly arena: LivingArena) {
    super('giantVacuum');
    this.reset();
  }

  /** 1, 2 o 3. */
  get stage(): 1 | 2 | 3 {
    if (this.hp > F.stage2At) return 1;
    if (this.hp > F.stage3At) return 2;
    return 3;
  }

  get roof(): number {
    return this.arena.floor - F.bodyHeight;
  }

  get brushX(): number {
    return this.x + this.facing * (F.bodyHalfWidth + F.brushOut);
  }

  endX(side: 1 | -1): number {
    const m = BOSS.wallMargin + F.bodyHalfWidth + 6;
    return side > 0 ? this.arena.x1 - m : this.arena.x0 + m;
  }

  /** Avisa (aspirar o embestir). */
  get revving(): boolean {
    return this.engaged && (this.mode === 'warn' || this.mode === 'rev');
  }

  get sucking(): boolean {
    return this.engaged && this.mode === 'suck';
  }

  /** Cúpula abierta y se le puede pegar. */
  get open(): boolean {
    return this.mode === 'spit' || this.mode === 'stun' || this.mode === 'jam';
  }

  override get pilotX(): number {
    return this.x - this.facing * F.pilotBack;
  }

  override get pilotY(): number {
    return this.roof - F.pilotHalfHeight - F.pilotPop * this.lid + 4 - this.pilotLift;
  }

  reset(): void {
    this.resetBase();
    this.x = this.arena.x1 + F.bodyHalfWidth + 60;
    this.y = this.arena.floor;
    this.facing = -1;
    this.mode = 'drive';
    this.modeTime = 0;
    this.lid = 0;
    this.balls = [];
    this.helper = { x: this.arena.x0 - 20, state: 'off', dir: 1 };
    this.pilotLift = 0;
    this.brush = 0;
    this.hitThisWindow = false;
    this.shots = 0;
    this.helped = false;
  }

  weakBox(): Box | null {
    if (!this.engaged || !this.open || this.lid < 0.5 || this.hitThisWindow) return null;
    // La cúpula y toda la tapa del robot: cayéndole encima se le pega (si fuera solo el medio,
    // llegando de costado el borde del cuerpo rebota antes de alcanzarla).
    const half = Math.max(F.weakHalfWidth, F.bodyHalfWidth);
    return { x0: this.x - half, y0: this.pilotY - F.pilotHalfHeight, x1: this.x + half, y1: this.roof + 6 };
  }

  harmBoxes(): HarmBox[] {
    if (!this.engaged) return [];
    const f = this.arena.floor;
    const spinning = this.mode === 'suck' || this.mode === 'charge' || this.mode === 'rev';
    const out: HarmBox[] = [
      { box: { x0: this.x - F.bodyHalfWidth, y0: this.roof, x1: this.x + F.bodyHalfWidth, y1: f }, fromX: this.x, hull: true },
      { box: box(this.brushX, f - F.brushHalfHeight, F.brushHalfWidth, F.brushHalfHeight), fromX: this.brushX + this.facing * 4, safe: !spinning },
    ];
    for (const b of this.balls) out.push({ box: box(b.x, f - F.ballHalfSize, F.ballHalfSize, F.ballHalfSize), fromX: b.x - Math.sign(b.vx) * 8 });
    return out;
  }

  override suction(): Suction | null {
    if (!this.sucking) return null;
    return { x: this.brushX, floor: this.arena.floor, dir: this.facing, reach: F.pullReach, speed: this.scaled(F.pullSpeed, F.pullSpeedMax) };
  }

  protected stepIntro(): boolean {
    const end = this.endX(1);
    this.x = Math.max(end, this.x - F.introSpeed);
    this.brush += 0.3;
    return this.x === end;
  }

  protected idle(): void {}

  protected override onFight(): void {
    this.startCycle();
  }

  protected override onHit(): void {
    const before = this.stageFor(this.hp + 1);
    this.hitThisWindow = true;
    if (this.stage !== before) {
      // Cambia de fase: ruge (sin golpes) y arranca el patrón nuevo.
      this.balls = [];
      this.setMode('roar');
      return;
    }
    // Un golpe por ventana: cierra antes.
    if (this.mode === 'spit') this.modeTime = Math.max(this.modeTime, this.scaled(F.spitFrames, F.spitFramesMin) - 30);
    if (this.mode === 'stun') this.modeTime = Math.max(this.modeTime, this.scaled(F.stunFrames, F.stunFramesMin) - 30);
    if (this.mode === 'jam') this.modeTime = Math.max(this.modeTime, F.jamFrames - 30);
  }

  protected override onDefeat(): void {
    this.balls = [];
    if (this.helper.state !== 'off') this.helper.state = 'leave';
  }

  private stageFor(hp: number): 1 | 2 | 3 {
    if (hp > F.stage2At) return 1;
    if (hp > F.stage3At) return 2;
    return 3;
  }

  private setMode(m: GiantMode): void {
    this.mode = m;
    this.modeTime = 0;
    if (m === 'spit' || m === 'stun' || m === 'jam') {
      this.hitThisWindow = false;
      this.shots = 0;
    }
  }

  /** Lejos de una punta, primero va a la más cercana; ahí arranca el patrón de la fase. */
  private startCycle(): void {
    const near: 1 | -1 = this.x > (this.arena.x0 + this.arena.x1) / 2 ? 1 : -1;
    if (Math.abs(this.x - this.endX(near)) > 2) {
      this.facing = near;
      this.setMode('drive');
      return;
    }
    // En la punta: mira al centro.
    this.facing = near > 0 ? -1 : 1;
    if (this.stage === 3 && !this.helped) {
      this.helped = true;
      this.helper = { x: this.arena.x0 - 20, state: 'run', dir: 1 };
      this.setMode('call');
      return;
    }
    this.setMode(this.stage === 2 ? 'rev' : 'warn');
  }

  protected act(_ctx: BossContext, out: BossEvent[]): void {
    this.modeTime++;
    this.stepBalls();
    this.stepHelper();
    const opening = this.open && !this.hitThisWindow && this.modeTime < this.windowFrames() - F.lidFrames;
    this.lid = Math.max(0, Math.min(1, this.lid + (opening ? 1 : -1) / F.lidFrames));
    if (this.mode !== 'stun' && this.mode !== 'spit' && this.mode !== 'turn') this.brush += this.mode === 'charge' || this.mode === 'suck' ? 0.6 : 0.25;
    switch (this.mode) {
      case 'drive': {
        const end = this.endX(this.facing);
        this.x += this.facing * this.scaled(F.driveSpeed, F.driveSpeedMax);
        if ((this.x - end) * this.facing >= 0) {
          this.x = end;
          this.setMode('turn');
        }
        break;
      }
      case 'turn':
        if (this.modeTime >= F.turnFrames) this.startCycle();
        break;
      case 'warn':
        if (this.modeTime >= this.scaled(F.warnFrames, F.warnFramesMin)) {
          this.setMode('suck');
          out.push({ type: 'fire', x: this.brushX, y: this.arena.floor - 8 });
        }
        break;
      case 'suck':
        if (this.modeTime >= this.scaled(F.suckFrames, F.suckFramesMax)) this.setMode(this.stage === 3 ? 'rev' : 'spit');
        break;
      case 'spit': {
        const total = Math.round(this.scaled(F.balls, F.ballsMax));
        if (this.shots < total && this.modeTime >= F.ballDelay + this.shots * F.ballEvery) this.spitBall(out);
        if (this.modeTime >= this.windowFrames() && this.lid === 0) {
          // Cruza hasta la otra punta.
          this.facing = this.x < (this.arena.x0 + this.arena.x1) / 2 ? 1 : -1;
          this.setMode('drive');
        }
        break;
      }
      case 'rev':
        if (this.modeTime >= this.scaled(F.revFrames, F.revFramesMin)) {
          this.setMode('charge');
          out.push({ type: 'fire', x: this.brushX, y: this.arena.floor - 8 });
        }
        break;
      case 'charge': {
        const end = this.endX(this.facing);
        this.x += this.facing * this.scaled(F.chargeSpeed, F.chargeSpeedMax);
        if ((this.x - end) * this.facing >= 0) {
          this.x = end;
          this.setMode('stun');
          out.push({ type: 'stuck', x: this.brushX, y: this.arena.floor - F.bodyHeight / 2 });
        }
        break;
      }
      case 'stun':
        if (this.modeTime >= this.windowFrames() && this.lid === 0) {
          this.facing = this.facing > 0 ? -1 : 1;
          this.startCycle();
        }
        break;
      case 'roar':
        if (this.modeTime >= F.roarFrames) this.startCycle();
        break;
      case 'call':
        // El Jefe corre hasta la rueda de atrás y la traba.
        if (this.helper.state === 'jam') {
          this.setMode('jam');
          out.push({ type: 'stuck', x: this.helper.x, y: this.arena.floor - 6 });
        }
        break;
      case 'jam':
        this.brush += 0.8;
        if (this.modeTime >= this.windowFrames() && this.lid === 0) {
          this.helper.state = 'leave';
          this.helper.dir = -1;
          this.setMode('warn');
        }
        break;
    }
    this.y = this.arena.floor;
  }

  private windowFrames(): number {
    if (this.mode === 'spit') return this.scaled(F.spitFrames, F.spitFramesMin);
    if (this.mode === 'stun') return this.scaled(F.stunFrames, F.stunFramesMin);
    if (this.mode === 'jam') return F.jamFrames;
    return 0;
  }

  /** Donde El Jefe traba la rueda (atrás del robot). */
  get wheelX(): number {
    return this.x - this.facing * (F.bodyHalfWidth - 10);
  }

  private stepHelper(): void {
    const h = this.helper;
    if (h.state === 'run') {
      const target = this.wheelX;
      h.dir = target > h.x ? 1 : -1;
      h.x += h.dir * F.helperSpeed;
      if (Math.abs(h.x - target) <= F.helperSpeed) {
        h.x = target;
        h.state = 'jam';
      }
    } else if (h.state === 'jam') {
      h.x = this.wheelX;
    } else if (h.state === 'leave') {
      h.dir = -1;
      h.x -= F.helperSpeed;
      if (h.x < this.arena.x0 - 40) h.state = 'off';
    }
  }

  private spitBall(out: BossEvent[]): void {
    this.shots++;
    const speed = this.scaled(F.ballSpeed, F.ballSpeedMax);
    this.balls.push({ x: this.brushX + this.facing * 4, vx: this.facing * speed, spin: 0 });
    out.push({ type: 'fire', x: this.brushX, y: this.arena.floor - 8 });
  }

  private stepBalls(): void {
    for (const b of this.balls) {
      b.x += b.vx;
      b.spin += b.vx;
    }
    this.balls = this.balls.filter((b) => b.x > this.arena.x0 + 4 && b.x < this.arena.x1 - 4);
  }

  protected stepDefeated(): void {
    this.stepBalls();
    this.stepHelper();
    this.lid = Math.min(1, this.lid + 0.05);
  }

  protected stepEscape(): void {
    // La Aspiradora salta de la cúpula; el robot queda apagado echando humo.
    this.lid = 1;
    this.pilotLift += 1.4;
    this.stepHelper();
  }

  protected blastPoint(): { x: number; y: number } {
    const k = Math.floor(this.phaseTime / BOSS.blastEvery);
    const fx = ((k * 37) % 9) / 8 - 0.5;
    const fy = ((k * 23) % 5) / 4;
    return { x: this.x + fx * F.bodyHalfWidth * 2, y: this.arena.floor - fy * F.bodyHeight };
  }
}
