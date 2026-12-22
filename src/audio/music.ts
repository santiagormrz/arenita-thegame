/**
 * Reproductor de música: programa las notas un poco antes de que suenen (lookahead) con un
 * temporizador, usando el `Sequencer` puro. Declarativo: `play(id)` no hace nada si ese tema ya
 * está sonando (o ya terminó, si era de una sola vez); `play(null)` corta la música.
 */
import { Sequencer } from './sequencer';
import type { Synth } from './synth';
import { song, type SongId } from './themes';

const LOOKAHEAD_S = 0.25;
const TICK_MS = 30;
/** Silencio corto antes de arrancar un tema (s). */
const START_GAP = 0.06;

export class MusicPlayer {
  private current: SongId | null = null;
  private seq: Sequencer | null = null;
  private timer: ReturnType<typeof setInterval> | null = null;
  /** Bus propio de cada tema: al cambiar se apaga y lo ya agendado deja de oírse. */
  private bus: GainNode | null = null;

  constructor(private readonly synth: Synth) {}

  get playing(): SongId | null {
    return this.current;
  }

  /** Terminó el tema actual (los de una sola vez). */
  get ended(): boolean {
    return this.seq?.ended(this.synth.ctx.currentTime) ?? true;
  }

  play(id: SongId | null): void {
    if (id === this.current) return;
    this.current = id;
    this.cut();
    if (!id) return;
    this.bus = this.synth.ctx.createGain();
    this.bus.connect(this.synth.music);
    this.seq = new Sequencer(song(id), this.synth.ctx.currentTime + START_GAP);
    this.schedule();
    this.timer = setInterval(() => this.schedule(), TICK_MS);
  }

  /** Vuelve a empezar el tema actual desde el principio. */
  restart(): void {
    const id = this.current;
    this.current = null;
    this.play(id);
  }

  private schedule(): void {
    const seq = this.seq;
    if (!seq) return;
    const now = this.synth.ctx.currentTime;
    const bus = this.bus ?? this.synth.music;
    for (const n of seq.collect(now + LOOKAHEAD_S)) this.synth.note(n.instrument, n.midi, n.time, n.duration, bus);
    if (seq.ended(now) && this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  /** Corta lo programado: apaga el bus del tema (con una rampa corta) y lo desconecta. */
  private cut(): void {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.seq = null;
    const bus = this.bus;
    this.bus = null;
    if (!bus) return;
    const t = this.synth.ctx.currentTime;
    bus.gain.setTargetAtTime(0, t, 0.02);
    setTimeout(() => bus.disconnect(), 400);
  }
}
