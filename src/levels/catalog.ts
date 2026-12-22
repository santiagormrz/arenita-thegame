import type { CutsceneId } from '../game/cutscenes';

/** Niveles jugables, en orden. Los de Tiled se cargan desde `public/levels/` en el arranque. */
export interface LevelEntry {
  id: string;
  title: string;
  /** Ruta del .tmj relativa a la página, o null para el sandbox (armado por código). */
  file: string | null;
  /** Escena corta después de la tabla de puntaje (al terminar una zona). */
  outro?: CutsceneId;
}

const FIRST: LevelEntry = { id: 'costanera-1', title: 'Costanera · Acto 1', file: 'levels/costanera-1.tmj' };

export const LEVELS: readonly LevelEntry[] = [
  FIRST,
  { id: 'costanera-2', title: 'Costanera · Acto 2', file: 'levels/costanera-2.tmj', outro: 'costaneraEnd' },
  { id: 'sandbox', title: 'Sandbox', file: null },
];

export const FIRST_LEVEL = FIRST.id;
export const SANDBOX_LEVEL = 'sandbox';

export function levelEntry(id: string): LevelEntry {
  return LEVELS.find((l) => l.id === id) ?? FIRST;
}

/** El que sigue a `id` (o null si era el último acto). El sandbox no tiene siguiente. */
export function nextLevel(id: string): string | null {
  if (id === SANDBOX_LEVEL) return null;
  const playable = LEVELS.filter((l) => l.file !== null);
  const i = playable.findIndex((l) => l.id === id);
  return playable[i + 1]?.id ?? null;
}
