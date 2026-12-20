import { NO_INPUT, type PhysicsInput } from '../../physics/player/PlayerBody';

/** Un paso grabado de Arenita: lo que apretó y dónde estaba. */
export interface HistoryEntry {
  input: PhysicsInput;
  x: number;
  y: number;
}

/** Buffer circular de los últimos pasos de Arenita, para que Alaska los repita con retraso. */
export class InputHistory {
  private readonly entries: HistoryEntry[];
  private head = 0;

  constructor(readonly size: number, x: number, y: number) {
    this.entries = Array.from({ length: size }, () => ({ input: { ...NO_INPUT }, x, y }));
  }

  /** Graba el paso actual. */
  push(input: PhysicsInput, x: number, y: number): void {
    this.head = (this.head + 1) % this.size;
    this.entries[this.head] = { input: { ...input }, x, y };
  }

  /** El paso grabado hace `delay` pasos (0 = el último), con 0 ≤ delay < size. */
  get(delay: number): HistoryEntry {
    const d = Math.min(Math.max(0, delay), this.size - 1);
    const entry = this.entries[(this.head - d + this.size) % this.size];
    if (!entry) throw new Error('Historial vacío');
    return entry;
  }

  /** Llena todo el historial con una posición quieta (al reaparecer o reiniciar). */
  fill(x: number, y: number): void {
    for (let i = 0; i < this.size; i++) this.entries[i] = { input: { ...NO_INPUT }, x, y };
  }
}
