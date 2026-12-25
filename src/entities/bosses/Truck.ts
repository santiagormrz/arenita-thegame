import { box, type Box } from '../../objects/geometry';
import { BossBase, type BossContext, type BossEvent, type HarmBox } from './Boss';
import { BOSS, TRUCK as T } from './bossConstants';

/** La arena de la persecución: un tramo recto de ruta, un ancho de pantalla. */
export interface ChaseArena {
  x0: number;
  x1: number;
  floor: number;
}

export type TruckMode = 'cruise' | 'door' | 'lean' | 'brake' | 'reverse' | 'return';

/** Una cubierta que cae del camión y rueda por la ruta hacia atrás. */
export interface Tire {
  x: number;
  y: number;
  vy: number;
  spin: number;
}

/**
 * La Aspiradora en un camión robot (jefe del Túnel). La ruta corre hacia la izquierda: quien la
 * pisa es arrastrado y tiene que correr para no quedarse atrás. El camión tira cubiertas por la
 * puerta de atrás (hay que saltarlas) y después afloja y La Aspiradora se asoma a mirar: ahí se le pega.
 * Cada tanto frena de golpe (luces de freno) y viene marcha atrás: hay que saltar por encima.
 */
export class Truck extends BossBase {
  mode: TruckMode = 'cruise';
  modeTime = 0;
  tires: Tire[] = [];
  /** Velocidad actual de la ruta (px/frame) y lo recorrido (para el dibujo). */
  speed = 0;
  distance = 0;
  /** Ataques desde la última frenada. */
  private attacks = 0;
  private pendingTire = 0;
  /** Cuánto se arrimó hacia atrás (al asomarse). */
  private back = 0;
  pilotLift = 0;

  constructor(readonly arena: ChaseArena) {
    super('truck');
    this.reset();
  }

  get homeX(): number {
    return this.arena.x1 - T.homeFromRight;
  }

  /** Lo que la ruta arrastra a quien la pisa (px/frame hacia la izquierda). */
  override get scroll(): number {
    return this.speed;
  }

  override get travelled(): number {
    return this.distance;
  }

  /** Luces de freno prendidas (aviso de la marcha atrás). */
  get braking(): boolean {
    return this.engaged && this.mode === 'brake';
  }

  /** Puerta de atrás abierta (0 cerrada, 1 abierta). */
  get door(): number {
    if (!this.engaged) return 0;
    if (this.mode === 'door') return Math.min(1, this.modeTime / (T.doorFrames * 0.5));
    if (this.mode === 'lean') return 1;
    return 0;
  }

  get rear(): number {
    return this.x - T.bodyHalfWidth;
  }

  override get pilotX(): number {
    return this.rear - (this.mode === 'lean' && this.engaged ? T.pilotHalfWidth - 2 : -T.pilotHalfWidth);
  }

  override get pilotY(): number {
    return this.arena.floor - T.pilotHeight - this.pilotLift;
  }

  reset(): void {
    this.resetBase();
    this.x = this.arena.x0 - T.bodyHalfWidth - 40;
    this.y = this.arena.floor;
    this.facing = 1;
    this.mode = 'cruise';
    this.modeTime = 0;
    this.tires = [];
    this.speed = 0;
    this.distance = 0;
    this.attacks = 0;
    this.pendingTire = 0;
    this.back = 0;
    this.pilotLift = 0;
  }

  weakBox(): Box | null {
    if (!this.engaged || this.mode !== 'lean') return null;
    return box(this.pilotX, this.pilotY, T.weakHalfWidth, T.weakHalfHeight);
  }

  harmBoxes(): HarmBox[] {
    if (!this.engaged) return [];
    const f = this.arena.floor;
    const out: HarmBox[] = [{ box: { x0: this.x - T.bodyHalfWidth, y0: f - T.bodyHeight, x1: this.x + T.bodyHalfWidth, y1: f }, fromX: this.x, hull: true }];
    for (const t of this.tires) out.push({ box: box(t.x, t.y, T.tireHalfSize, T.tireHalfSize), fromX: t.x - 8 });
    return out;
  }

  private rampSpeed(target: number): void {
    this.speed += Math.max(-T.scrollRamp, Math.min(T.scrollRamp, target - this.speed));
    this.distance += this.speed;
  }

  protected stepIntro(): boolean {
    this.rampSpeed(T.scroll);
    this.x = Math.min(this.homeX, this.x + T.introSpeed);
    return this.x === this.homeX && this.speed >= T.scroll - 1e-6;
  }

  protected idle(): void {
    this.rampSpeed(T.scroll);
  }

  protected override onFight(): void {
    this.setMode('cruise');
  }

  protected override onHit(): void {
    // Se mete adentro y acelera para alejarse.
    if (this.mode === 'lean') this.setMode('cruise');
  }

  protected override onDefeat(): void {
    this.tires = [];
  }

  private setMode(m: TruckMode): void {
    this.mode = m;
    this.modeTime = 0;
  }

  private get sway(): number {
    return Math.sin((this.t / T.swayPeriod) * Math.PI * 2) * T.swayAmplitude;
  }

  protected act(_ctx: BossContext, out: BossEvent[]): void {
    this.modeTime++;
    this.rampSpeed(this.mode === 'lean' ? T.leanScroll : this.scaled(T.scroll, T.scrollMax));
    this.stepTires();
    const home = this.homeX + this.sway;
    switch (this.mode) {
      case 'cruise':
        this.back = Math.max(0, this.back - 2);
        this.x += Math.max(-2, Math.min(2, home - this.back - this.x));
        if (this.modeTime >= this.scaled(T.cruiseFrames, T.cruiseFramesMin)) {
          if (this.attacks >= T.brakeEvery - 1) {
            this.attacks = 0;
            this.setMode('brake');
          } else {
            this.attacks++;
            this.setMode('door');
          }
        }
        break;
      case 'door':
        this.x += Math.max(-2, Math.min(2, home - this.x));
        if (this.modeTime === T.doorFrames) {
          this.throwTire(out);
          if (this.hp <= T.doubleTireHp) this.pendingTire = T.secondTireDelay;
        }
        if (this.pendingTire > 0 && --this.pendingTire === 0) this.throwTire(out);
        if (this.modeTime >= T.doorFrames + (this.hp <= T.doubleTireHp ? T.secondTireDelay + 4 : 8)) this.setMode('lean');
        break;
      case 'lean':
        this.back = Math.min(T.leanBack, this.back + 1.5);
        this.x += Math.max(-2, Math.min(2, home - this.back - this.x));
        if (this.modeTime >= this.scaled(T.leanFrames, T.leanFramesMin)) this.setMode('cruise');
        break;
      case 'brake':
        if (this.modeTime >= this.scaled(T.brakeFrames, T.brakeFramesMin)) {
          this.setMode('reverse');
          out.push({ type: 'fire', x: this.rear, y: this.arena.floor - 10 });
        }
        break;
      case 'reverse': {
        const stop = this.arena.x0 + T.reverseStop + T.bodyHalfWidth;
        this.x = Math.max(stop, this.x - T.reverseSpeed);
        if (this.x === stop) {
          this.setMode('return');
          out.push({ type: 'stuck', x: this.rear, y: this.arena.floor - T.bodyHeight / 2 });
        }
        break;
      }
      case 'return':
        this.x = Math.min(home, this.x + this.scaled(T.returnSpeed, T.returnSpeed * 1.3));
        if (this.x >= home - 0.5) this.setMode('cruise');
        break;
    }
  }

  private throwTire(out: BossEvent[]): void {
    const x = this.rear - T.tireHalfSize;
    const y = this.arena.floor - 30;
    this.tires.push({ x, y, vy: T.tireVy, spin: 0 });
    out.push({ type: 'fire', x, y });
  }

  /** Las cubiertas ruedan hacia atrás (la ruta más su propio rodar) y pican en el piso. */
  private stepTires(): void {
    const floor = this.arena.floor - T.tireHalfSize;
    for (const t of this.tires) {
      t.x -= this.speed + T.tireRoll;
      t.spin += this.speed + T.tireRoll;
      t.vy += T.tireGravity;
      t.y += t.vy;
      if (t.y > floor) {
        t.y = floor;
        t.vy = Math.abs(t.vy) > 1 ? -Math.abs(t.vy) * T.tireBounce : 0;
      }
    }
    this.tires = this.tires.filter((t) => t.x > this.arena.x0 - 40);
  }

  protected stepDefeated(): void {
    this.rampSpeed(0);
    this.stepTires();
    this.x += Math.max(-1, Math.min(1, this.homeX - this.x));
  }

  protected stepEscape(): void {
    this.rampSpeed(0);
    // El camión sigue de largo y La Aspiradora sale volando por el techo.
    this.x += 2.5;
    this.pilotLift += 1.6;
  }

  protected blastPoint(): { x: number; y: number } {
    const k = Math.floor(this.phaseTime / BOSS.blastEvery);
    const fx = ((k * 37) % 9) / 8 - 0.5;
    const fy = ((k * 23) % 5) / 4;
    return { x: this.x + fx * T.bodyHalfWidth * 2, y: this.arena.floor - fy * T.bodyHeight };
  }
}
