/** Cuándo se entra a la etapa especial y qué deja ganar. Puro. */
import type { RunCarry } from '../run';
import { BALLOON } from './balloonConstants';

/**
 * Llegar a Santi con 50 croquetas o más lleva a la etapa especial, mientras falten ovillos.
 * Devuelve qué ovillo se juega (0 a 6), o null si no corresponde.
 */
export function specialStageFor(croquetas: number, ovillos: number): number | null {
  if (croquetas < BALLOON.entryCroquetas || ovillos >= BALLOON.ovillos) return null;
  return Math.max(0, ovillos);
}

/** Ganar un ovillo da un continue para la partida. */
export function rewardOvillo(run: RunCarry): RunCarry {
  return { ...run, continues: run.continues + 1 };
}

/** Con los 7 ovillos, el final es el verdadero. */
export function hasTrueEnding(ovillos: number): boolean {
  return ovillos >= BALLOON.ovillos;
}
