import { TALLY } from './gameConstants';

/** Fases de la llegada a Santi (GDD §5.2). */
export type ArrivalPhase = 'brake' | 'serve' | 'eat' | 'pet' | 'tally' | 'done';

/** Duraciones (frames) y distancias (px) de la llegada. */
export const ARRIVAL = {
  /** A esta distancia de Santi se corta el control y se frena. */
  reach: 160,
  /** Donde termina parada Arenita, a la izquierda de Santi. */
  stopOffset: 40,
  /** Donde Santi apoya el tazón (entre los dos). */
  bowlOffset: 22,
  /** Alaska se sienta a esta distancia detrás de Arenita. */
  companionGap: 30,
  /** Frenado como mucho este tiempo; después sigue igual. */
  maxBrakeFrames: 240,
  serveFrames: 70,
  eatFrames: 120,
  petFrames: 80,
  /** Con la tabla completa, pasa sola al siguiente acto después de esto. */
  doneFrames: 300,
  /** Saltar acelera la secuencia recién pasado este tiempo desde que llegó. */
  skipAfter: 60,
} as const;

export type ArrivalEvent = 'serve' | 'crunch' | 'tallyTick' | 'tallyDone' | 'finished';

/** Bonus por tiempo: el del primer escalón que alcance. */
export function timeBonus(frames: number): number {
  const seconds = frames / 60;
  for (const step of TALLY.timeBonus) if (seconds <= step.upTo) return step.bonus;
  return 0;
}

export function croquetaBonus(croquetas: number): number {
  return croquetas * TALLY.croquetaBonus;
}

/**
 * La secuencia de llegada: Arenita frena, Santi sirve el tazón ("¡Ahí están mis chicas!"),
 * Arenita come, Santi las acaricia y se cuenta la tabla de puntaje. Lógica pura: la sesión
 * la avanza y la escena la dibuja.
 */
export class Arrival {
  phase: ArrivalPhase = 'brake';
  /** Frames en la fase actual y desde que llegó. */
  t = 0;
  total = 0;
  /** Lo que queda por contar de cada bonus. */
  timeLeft: number;
  croquetaLeft: number;
  readonly timeBonus: number;
  readonly croquetaBonus: number;
  raceLeft: number;
  finished = false;

  constructor(
    /** X de Santi (la meta). */
    readonly goalX: number,
    readonly floorY: number,
    /** Tiempo del acto (frames) y croquetas al llegar. */
    readonly timeFrames: number,
    croquetas: number,
    /** Hubo carrera en el acto (`raceBonus` es lo que ganó: 0 si perdió). */
    readonly raced = false,
    readonly raceBonus = 0,
  ) {
    this.raceLeft = raceBonus;
    this.timeBonus = this.timeLeft = timeBonus(timeFrames);
    this.croquetaBonus = this.croquetaLeft = croquetaBonus(croquetas);
  }

  get stopX(): number {
    return this.goalX - ARRIVAL.stopOffset;
  }

  get bowlX(): number {
    return this.goalX - ARRIVAL.bowlOffset;
  }

  /** El tazón está en el piso (desde que Santi lo apoya). */
  get bowlDown(): boolean {
    return this.phase !== 'brake' && !(this.phase === 'serve' && this.t < ARRIVAL.serveFrames / 2);
  }

  /**
   * Avanza un frame. `stopped` = Arenita ya está quieta en su lugar. Devuelve los eventos y
   * cuántos puntos pasar al puntaje en este frame.
   */
  step(stopped: boolean, jumpPressed: boolean): { events: ArrivalEvent[]; points: number } {
    const events: ArrivalEvent[] = [];
    let points = 0;
    this.t++;
    this.total++;
    const skip = jumpPressed && this.total > ARRIVAL.skipAfter;

    switch (this.phase) {
      case 'brake':
        if (stopped || this.t >= ARRIVAL.maxBrakeFrames) this.enter('serve');
        break;
      case 'serve':
        if (this.t === Math.floor(ARRIVAL.serveFrames / 2)) events.push('serve');
        if (this.t >= ARRIVAL.serveFrames) this.enter('eat');
        break;
      case 'eat':
        if (this.t % 20 === 1) events.push('crunch');
        if (this.t >= ARRIVAL.eatFrames) this.enter('pet');
        break;
      case 'pet':
        if (this.t >= ARRIVAL.petFrames) this.enter('tally');
        break;
      case 'tally': {
        const all = skip;
        const fromTime = all ? this.timeLeft : Math.min(this.timeLeft, TALLY.countPerFrame);
        const fromCroq = all ? this.croquetaLeft : Math.min(this.croquetaLeft, TALLY.countPerFrame);
        const fromRace = all ? this.raceLeft : Math.min(this.raceLeft, TALLY.countPerFrame);
        this.timeLeft -= fromTime;
        this.croquetaLeft -= fromCroq;
        this.raceLeft -= fromRace;
        points = fromTime + fromCroq + fromRace;
        if (points > 0 && this.t % 4 === 0) events.push('tallyTick');
        if (this.timeLeft === 0 && this.croquetaLeft === 0 && this.raceLeft === 0) {
          events.push('tallyDone');
          this.enter('done');
        }
        return { events, points };
      }
      case 'done':
        if (!this.finished && (this.t >= ARRIVAL.doneFrames || skip)) {
          this.finished = true;
          events.push('finished');
        }
        break;
    }
    // Saltar adelanta la escena hasta la tabla (y la tabla, hasta el final).
    if (skip && (this.phase === 'serve' || this.phase === 'eat' || this.phase === 'pet')) this.enter('tally');
    return { events, points };
  }

  private enter(phase: ArrivalPhase): void {
    this.phase = phase;
    this.t = 0;
  }
}
