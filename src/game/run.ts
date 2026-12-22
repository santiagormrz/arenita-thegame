/**
 * La partida entre actos: puntaje, vidas y continues que pasan de un acto al siguiente, y la
 * pantalla de "¿Continuar?" después de quedarse sin vidas. Puro.
 */
import { GAME } from './gameConstants';

export const RUN = {
  /** Continues con los que empieza cada partida. */
  startContinues: 2,
  /** Cuenta regresiva de "¿Continuar?" (frames). */
  continueFrames: 10 * 60,
  /** "Fin del juego" se ve esto antes de volver al título (frames). */
  gameOverFrames: 240,
  /** Antes de aceptar la entrada en estas pantallas (frames): que no se saltee sin querer. */
  inputDelay: 30,
} as const;

export interface RunCarry {
  score: number;
  lives: number;
  continues: number;
}

export function newRun(): RunCarry {
  return { score: 0, lives: GAME.startLives, continues: RUN.startContinues };
}

/** Usar un continue: el acto vuelve a empezar con las vidas iniciales y el puntaje en cero. */
export function useContinue(run: RunCarry): RunCarry {
  return { score: 0, lives: GAME.startLives, continues: Math.max(0, run.continues - 1) };
}

export type GameOverResult = 'continue' | 'quit';

/**
 * Pantalla después de perder la última vida: con continues, "¿Continuar?" con cuenta regresiva
 * (salto = sí; al llegar a cero, no); sin continues, "Fin del juego" y al título.
 */
export class GameOverScreen {
  time = 0;
  result: GameOverResult | null = null;

  constructor(readonly continues: number) {}

  get offersContinue(): boolean {
    return this.continues > 0;
  }

  /** Segundos que muestra la cuenta (9 … 0). */
  get countdown(): number {
    return Math.max(0, Math.ceil((RUN.continueFrames - this.time) / 60) - 1);
  }

  step(confirm: boolean): GameOverResult | null {
    if (this.result) return null;
    this.time++;
    const ready = this.time > RUN.inputDelay;
    if (this.offersContinue) {
      if (ready && confirm) this.result = 'continue';
      else if (this.time >= RUN.continueFrames) this.result = 'quit';
    } else if (this.time >= RUN.gameOverFrames || (ready && confirm)) {
      this.result = 'quit';
    }
    return this.result;
  }
}
