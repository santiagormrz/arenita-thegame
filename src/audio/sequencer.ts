/**
 * Secuenciador (puro): dice qué notas de una canción caen en una ventana de tiempo, para que el
 * reproductor las programe un poco antes de que suenen (lookahead). Repite las canciones con loop.
 */
import type { InstrumentId } from './instruments';
import type { Song } from './song';
import type { DrumKind } from './track';

export interface ScheduledNote {
  /** Segundos (en el reloj del AudioContext). */
  time: number;
  duration: number;
  midi: number | null;
  drum: DrumKind | null;
  instrument: InstrumentId;
}

export class Sequencer {
  /** Hasta dónde ya se entregaron notas (segundos). */
  private until: number;

  constructor(
    readonly song: Song,
    readonly startTime: number,
  ) {
    this.until = startTime;
  }

  get length(): number {
    return this.song.steps * this.song.stepSeconds;
  }

  /** Terminó (solo las que no se repiten). */
  ended(now: number): boolean {
    return !this.song.loop && now >= this.startTime + this.length;
  }

  /** Las notas que empiezan entre lo ya entregado y `to` (cada nota se entrega una sola vez). */
  collect(to: number): ScheduledNote[] {
    const from = this.until;
    if (to <= from) return [];
    this.until = to;
    const { song } = this;
    const len = this.length;
    if (len <= 0) return [];
    const out: ScheduledNote[] = [];
    const firstLoop = Math.max(0, Math.floor((from - this.startTime) / len));
    const lastLoop = song.loop ? Math.floor((to - this.startTime) / len) : 0;
    for (let loop = firstLoop; loop <= lastLoop; loop++) {
      const base = this.startTime + loop * len;
      for (const track of song.tracks) {
        for (const n of track.notes) {
          const time = base + n.step * song.stepSeconds;
          if (time < from || time >= to) continue;
          out.push({ time, duration: n.length * song.stepSeconds, midi: n.midi, drum: n.drum, instrument: track.instrument });
        }
      }
    }
    return out.sort((a, b) => a.time - b.time);
  }
}
