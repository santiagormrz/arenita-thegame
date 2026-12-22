/**
 * Pistas de música escritas como texto (puro). Cada palabra es un paso:
 * - una nota ("C4", "F#5", "Bb3") empieza una nota nueva;
 * - "-" alarga la nota anterior un paso;
 * - "." es silencio;
 * - percusión: "k" bombo, "s" redoblante, "h" platillo cerrado, "o" platillo abierto;
 * - "|" separa compases (se ignora, es para leer).
 */
import { noteToMidi } from './notes';

export type DrumKind = 'kick' | 'snare' | 'hat' | 'openHat';

const DRUMS: Readonly<Record<string, DrumKind>> = { k: 'kick', s: 'snare', h: 'hat', o: 'openHat' };

export interface NoteEvent {
  /** Paso donde empieza (en semicorcheas). */
  step: number;
  /** Duración en pasos. */
  length: number;
  midi: number | null;
  drum: DrumKind | null;
}

export interface ParsedTrack {
  notes: NoteEvent[];
  /** Largo total en pasos. */
  steps: number;
}

/** `stepsPerToken`: cuántas semicorcheas vale cada palabra (2 = corcheas). */
export function parseTrack(text: string, stepsPerToken = 1, transpose = 0): ParsedTrack {
  const notes: NoteEvent[] = [];
  let step = 0;
  let last: NoteEvent | null = null;
  for (const token of text.split(/\s+/)) {
    if (token === '' || token === '|') continue;
    if (token === '-') {
      if (last) last.length += stepsPerToken;
    } else if (token === '.') {
      last = null;
    } else {
      const drum = DRUMS[token];
      if (drum) {
        last = { step, length: stepsPerToken, midi: null, drum };
      } else {
        const midi = noteToMidiOrThrow(token);
        last = { step, length: stepsPerToken, midi: midi + transpose, drum: null };
      }
      notes.push(last);
    }
    step += stepsPerToken;
  }
  return { notes, steps: step };
}


function noteToMidiOrThrow(token: string): number {
  const midi = noteToMidi(token);
  if (midi === null) throw new Error(`Nota inválida: "${token}"`);
  return midi;
}
