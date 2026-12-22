/** Una canción: tempo, si se repite y sus pistas (cada una con su instrumento). Puro. */
import type { InstrumentId } from './instruments';
import { parseTrack, type NoteEvent } from './track';

export interface TrackDef {
  instrument: InstrumentId;
  /** Texto de la pista (ver `parseTrack`). */
  text: string;
  /** Semicorcheas por palabra (por defecto 2: corcheas). */
  stepsPerToken?: number;
  transpose?: number;
}

export interface SongDef {
  /** Negras por minuto. */
  bpm: number;
  loop: boolean;
  tracks: TrackDef[];
}

export interface Track {
  instrument: InstrumentId;
  notes: NoteEvent[];
}

export interface Song {
  bpm: number;
  loop: boolean;
  /** Largo en semicorcheas (todas las pistas miden lo mismo). */
  steps: number;
  /** Segundos por semicorchea. */
  stepSeconds: number;
  tracks: Track[];
}

/** Arma la canción y verifica que todas las pistas tengan el mismo largo. */
export function buildSong(def: SongDef): Song {
  const parsed = def.tracks.map((t) => ({ instrument: t.instrument, ...parseTrack(t.text, t.stepsPerToken ?? 2, t.transpose ?? 0) }));
  const steps = parsed[0]?.steps ?? 0;
  parsed.forEach((t, i) => {
    if (t.steps !== steps) throw new Error(`La pista ${i} (${t.instrument}) mide ${t.steps} pasos y la primera ${steps}`);
  });
  return { bpm: def.bpm, loop: def.loop, steps, stepSeconds: 60 / def.bpm / 4, tracks: parsed.map((t) => ({ instrument: t.instrument, notes: t.notes })) };
}

/** Repite un trozo de texto `n` veces. */
export function repeat(text: string, n: number): string {
  return Array.from({ length: n }, () => text).join(' | ');
}
