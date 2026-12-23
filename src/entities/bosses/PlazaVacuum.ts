import { box, type Box } from '../../objects/geometry';
import { BossBase, type BossContext, type BossEvent, type HarmBox, type Suction } from './Boss';
import { BOSS, PLAZA as P } from './bossConstants';

/** La arena de la plaza: un piso plano, un ancho de pantalla. */
export interface PlazaArena {
  x0: number;
  x1: number;
  floor: number;
}

export type PlazaMode = 'gulp' | 'spit' | 'drive' | 'turn' | 'warn' | 'suck';

/** Una bola de pelusa que escupe: rueda por el piso. */
export interface DustBall {
  x: number;
  vx: number;
  spin: number;
}

/** Quién de la banda (para el dibujo). */
export type BandLook = 'jefe' | 'skinny' | 'chubby' | 'thrower';

/**
 * Un gato de la banda: espera en la plaza, La Aspiradora lo aspira al empezar (`inside`) y sale
 * corriendo cuando la bolsa revienta.
 */
export interface BandCat {
  look: BandLook;
  x: number;
  y: number;
  /** 0 parado, 1 adentro de la bolsa. */
  sucked: number;
  state: 'wait' | 'inside' | 'free';
  dir: 1 | -1;
}

/**
 * La Aspiradora en una aspiradora gigante (jefe de Vicoer). Llega a la plaza con la banda y la
 * traiciona: los aspira a todos. Ciclo: va hasta una punta, da la vuelta, ruge (aviso) y aspira
 * (arrastra hacia el cabezal, que lastima: hay que correr para el otro lado). Después abre la
 * cúpula y escupe bolas de pelusa que ruedan (hay que saltarlas): ahí se le pega a La Aspiradora.
 * Al vencerla revienta la bolsa y la banda se escapa.
 */
export class PlazaVacuum extends BossBase {
  mode: PlazaMode = 'gulp';
  modeTime = 0;
  /** Cúpula: 0 cerrada, 1 abierta. */
  lid = 0;
  balls: DustBall[] = [];
  band: BandCat[] = [];
  pilotLift = 0;
  private hitThisSpit = false;
  private shots = 0;

  constructor(readonly arena: PlazaArena) {
    super('plazaVacuum');
    this.reset();
  }

  get roof(): number {
    return this.arena.floor - P.bodyHeight;
  }

  /** Centro del cabezal (adelante). */
  get nozzleX(): number {
    return this.x + this.facing * (P.bodyHalfWidth + P.nozzleOut);
  }

  get nozzleY(): number {
    return this.arena.floor - P.nozzleHalfHeight;
  }

  /** Donde da la vuelta en cada punta (el cabezal mirando al centro). */
  endX(side: 1 | -1): number {
    const m = BOSS.wallMargin + P.bodyHalfWidth + 8;
    return side > 0 ? this.arena.x1 - m : this.arena.x0 + m;
  }

  /** Ruge antes de aspirar (aviso). */
  get revving(): boolean {
    return this.engaged && this.mode === 'warn';
  }

  get sucking(): boolean {
    return this.engaged && (this.mode === 'suck' || this.mode === 'gulp');
  }

  override get pilotX(): number {
    return this.x - this.facing * P.pilotBack;
  }

  override get pilotY(): number {
    return this.roof - P.pilotHalfHeight - P.pilotPop * this.lid + 4 - this.pilotLift;
  }

  reset(): void {
    this.resetBase();
    this.x = this.arena.x1 + P.bodyHalfWidth + 60;
    this.y = this.arena.floor;
    this.facing = -1;
    this.mode = 'gulp';
    this.modeTime = 0;
    this.lid = 0;
    this.balls = [];
    this.pilotLift = 0;
    this.hitThisSpit = false;
    this.shots = 0;
    const looks: BandLook[] = ['thrower', 'chubby', 'skinny', 'jefe'];
    this.band = looks.map((look, i) => ({ look, x: this.arena.x0 + P.bandFrom + i * P.bandGap, y: this.arena.floor, sucked: 0, state: 'wait', dir: 1 }));
  }

  weakBox(): Box | null {
    if (!this.engaged || this.mode !== 'spit' || this.lid < 0.5 || this.hitThisSpit) return null;
    return box(this.pilotX, this.pilotY, P.pilotHalfWidth, P.pilotHalfHeight);
  }

  harmBoxes(): HarmBox[] {
    if (!this.engaged) return [];
    const f = this.arena.floor;
    const out: HarmBox[] = [
      { box: { x0: this.x - P.bodyHalfWidth, y0: this.roof, x1: this.x + P.bodyHalfWidth, y1: f }, fromX: this.x, hull: true },
      { box: box(this.nozzleX, this.nozzleY, P.nozzleHalfWidth, P.nozzleHalfHeight), fromX: this.nozzleX + this.facing * 4, safe: this.mode !== 'suck' },
    ];
    for (const b of this.balls) out.push({ box: box(b.x, f - P.ballHalfSize, P.ballHalfSize, P.ballHalfSize), fromX: b.x - Math.sign(b.vx) * 8 });
    return out;
  }

  override suction(): Suction | null {
    if (!this.engaged || this.mode !== 'suck') return null;
    return { x: this.nozzleX, floor: this.arena.floor, dir: this.facing, reach: P.pullReach, speed: this.scaled(P.pullSpeed, P.pullSpeedMax) };
  }

  protected stepIntro(): boolean {
    const end = this.endX(1);
    this.x = Math.max(end, this.x - P.introSpeed);
    return this.x === end;
  }

  protected idle(): void {}

  protected override onFight(): void {
    this.setMode('gulp');
  }

  protected override onHit(): void {
    // Un golpe por cúpula abierta: la cierra y arranca antes.
    this.hitThisSpit = true;
    if (this.mode === 'spit') this.modeTime = Math.max(this.modeTime, this.scaled(P.spitFrames, P.spitFramesMin) - 30);
  }

  protected override onDefeat(): void {
    this.balls = [];
    // Revienta la bolsa: la banda sale corriendo hacia la izquierda (lejos de la máquina).
    for (const c of this.band) {
      c.state = 'free';
      c.sucked = 0;
      c.x = this.x - this.facing * P.bodyHalfWidth;
      c.dir = -1;
    }
  }

  private setMode(m: PlazaMode): void {
    this.mode = m;
    this.modeTime = 0;
  }

  protected act(_ctx: BossContext, out: BossEvent[]): void {
    this.modeTime++;
    this.stepBalls();
    const lidOpen = this.mode === 'spit' && !this.hitThisSpit && this.modeTime < this.scaled(P.spitFrames, P.spitFramesMin) - P.lidFrames;
    this.lid = Math.max(0, Math.min(1, this.lid + (lidOpen ? 1 : -1) / P.lidFrames));
    switch (this.mode) {
      case 'gulp':
        this.stepGulp();
        if (this.modeTime >= P.gulpFrames) this.startSpit();
        break;
      case 'spit': {
        const total = Math.round(this.scaled(P.balls, P.ballsMax));
        if (this.shots < total && this.modeTime >= P.ballDelay + this.shots * P.ballEvery) this.spitBall(out);
        if (this.modeTime >= this.scaled(P.spitFrames, P.spitFramesMin) && this.lid === 0) {
          // Sale hacia la otra punta: el cabezal adelante.
          this.facing = this.x < (this.arena.x0 + this.arena.x1) / 2 ? 1 : -1;
          this.setMode('drive');
        }
        break;
      }
      case 'drive': {
        const end = this.endX(this.facing);
        this.x += this.facing * this.scaled(P.driveSpeed, P.driveSpeedMax);
        if ((this.x - end) * this.facing >= 0) {
          this.x = end;
          this.setMode('turn');
        }
        break;
      }
      case 'turn':
        if (this.modeTime >= P.turnFrames) {
          this.facing = this.facing > 0 ? -1 : 1;
          this.setMode('warn');
        }
        break;
      case 'warn':
        if (this.modeTime >= this.scaled(P.warnFrames, P.warnFramesMin)) {
          this.setMode('suck');
          out.push({ type: 'fire', x: this.nozzleX, y: this.nozzleY });
        }
        break;
      case 'suck':
        if (this.modeTime >= this.scaled(P.suckFrames, P.suckFramesMax)) this.startSpit();
        break;
    }
    this.y = this.arena.floor;
  }

  private startSpit(): void {
    this.setMode('spit');
    this.hitThisSpit = false;
    this.shots = 0;
  }

  /** La banda vuela hacia el cabezal y desaparece en la bolsa. */
  private stepGulp(): void {
    const k = this.modeTime / P.gulpFrames;
    for (const [i, c] of this.band.entries()) {
      if (c.state !== 'wait') continue;
      // Los más cercanos primero.
      const start = 0.12 * (this.band.length - 1 - i);
      c.sucked = Math.max(0, Math.min(1, (k - start) / 0.4));
      if (c.sucked >= 1) c.state = 'inside';
    }
  }

  private spitBall(out: BossEvent[]): void {
    this.shots++;
    const speed = this.scaled(P.ballSpeed, P.ballSpeedMax);
    this.balls.push({ x: this.nozzleX + this.facing * 4, vx: this.facing * speed, spin: 0 });
    out.push({ type: 'fire', x: this.nozzleX, y: this.nozzleY });
  }

  private stepBalls(): void {
    for (const b of this.balls) {
      b.x += b.vx;
      b.spin += b.vx;
    }
    this.balls = this.balls.filter((b) => b.x > this.arena.x0 + 4 && b.x < this.arena.x1 - 4);
  }

  private stepBand(): void {
    for (const c of this.band) if (c.state === 'free') c.x += c.dir * P.bandFleeSpeed;
  }

  protected stepDefeated(): void {
    this.stepBalls();
    this.stepBand();
    this.lid = Math.min(1, this.lid + 0.05);
  }

  protected stepEscape(): void {
    // La Aspiradora sale volando por la cúpula; la máquina queda tirada echando humo.
    this.lid = 1;
    this.pilotLift += 1.6;
    this.stepBand();
  }

  protected blastPoint(): { x: number; y: number } {
    const k = Math.floor(this.phaseTime / BOSS.blastEvery);
    const fx = ((k * 37) % 9) / 8 - 0.5;
    const fy = ((k * 23) % 5) / 4;
    return { x: this.x + fx * P.bodyHalfWidth * 2, y: this.arena.floor - fy * P.bodyHeight };
  }
}
