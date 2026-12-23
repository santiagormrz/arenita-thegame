/** Quién habla en una escena (para el nombre y el color de la caja de diálogo). */
export type Speaker = 'aspiradora' | 'santi' | 'arenita' | 'alaska' | 'jefe' | 'narrador';

export type CutsceneStep =
  /** Una línea de diálogo: aparece letra por letra; salto la completa o pasa a la siguiente. */
  | { kind: 'say'; speaker: Speaker; text: string }
  /** Un cartel a pantalla completa durante `frames` (salto lo saltea). */
  | { kind: 'card'; title: string; subtitle?: string; frames: number }
  /** Una pausa sin texto. */
  | { kind: 'wait'; frames: number };

export const CUTSCENE = {
  /** Letras por frame al escribir una línea. */
  charsPerFrame: 0.8,
  /** Si nadie toca nada, la línea pasa sola después de esto (frames, con la línea completa). */
  autoAdvanceFrames: 210,
  /** Frames sin aceptar el botón al empezar cada paso (para no saltear sin querer). */
  inputDelay: 8,
} as const;

export type CutsceneEvent = 'step' | 'done';

/**
 * Una escena corta: una lista de pasos (diálogo, carteles, pausas) que se avanzan con el botón
 * de salto o solos con el tiempo. Lógica pura: la escena de Phaser solo dibuja `current`.
 */
export class Cutscene {
  index = 0;
  /** Frames en el paso actual. */
  time = 0;
  /** Letras visibles de la línea actual. */
  private chars = 0;
  /** Frames desde que la línea quedó completa. */
  private shownFor = 0;

  constructor(readonly steps: readonly CutsceneStep[]) {}

  get done(): boolean {
    return this.index >= this.steps.length;
  }

  get current(): CutsceneStep | null {
    return this.steps[this.index] ?? null;
  }

  /** El texto de la línea actual tal como se ve ahora (letra por letra). */
  get visibleText(): string {
    const s = this.current;
    return s?.kind === 'say' ? s.text.slice(0, Math.floor(this.chars)) : '';
  }

  /** La línea actual ya se ve entera. */
  get lineComplete(): boolean {
    const s = this.current;
    return s?.kind !== 'say' || this.chars >= s.text.length;
  }

  /** Avanza un frame. `advance` = se apretó el botón este frame. */
  step(advance: boolean): CutsceneEvent[] {
    const s = this.current;
    if (!s) return [];
    this.time++;
    const press = advance && this.time > CUTSCENE.inputDelay;
    switch (s.kind) {
      case 'say':
        if (!this.lineComplete) {
          if (press) this.chars = s.text.length;
          else this.chars = Math.min(s.text.length, this.chars + CUTSCENE.charsPerFrame);
          return [];
        }
        this.shownFor++;
        if (press || this.shownFor >= CUTSCENE.autoAdvanceFrames) return this.next();
        return [];
      case 'card':
      case 'wait':
        if (press || this.time >= s.frames) return this.next();
        return [];
    }
  }

  /** Saltea todo lo que queda. */
  skip(): CutsceneEvent[] {
    if (this.done) return [];
    this.index = this.steps.length;
    return ['done'];
  }

  private next(): CutsceneEvent[] {
    this.index++;
    this.time = 0;
    this.chars = 0;
    this.shownFor = 0;
    return this.done ? ['step', 'done'] : ['step'];
  }
}
