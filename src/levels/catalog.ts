import type { CutsceneId } from '../game/cutscenes';

/** Niveles jugables, en orden. Los de Tiled se cargan desde `public/levels/` en el arranque. */
export interface LevelEntry {
  id: string;
  title: string;
  /** Ruta del .tmj relativa a la página, o null para el sandbox (armado por código). */
  file: string | null;
  /** Escena corta después de la tabla de puntaje (al terminar una zona). */
  outro?: CutsceneId;
  /** Último acto: después de su escena viene el final del juego (y los créditos). */
  ending?: boolean;
}

/** Tutorial cortito antes del primer acto: consejos de controles y objetivos. */
const TUTORIAL: LevelEntry = { id: 'tutorial', title: 'Primeros pasos', file: 'levels/tutorial.tmj' };

const FIRST: LevelEntry = { id: 'costanera-1', title: 'Costanera · Acto 1', file: 'levels/costanera-1.tmj' };

export const LEVELS: readonly LevelEntry[] = [
  TUTORIAL,
  FIRST,
  { id: 'costanera-2', title: 'Costanera · Acto 2', file: 'levels/costanera-2.tmj', outro: 'costaneraEnd' },
  { id: 'barrancas-1', title: 'Barrancas · Acto 1', file: 'levels/barrancas-1.tmj' },
  { id: 'barrancas-2', title: 'Barrancas · Acto 2', file: 'levels/barrancas-2.tmj', outro: 'barrancasEnd' },
  { id: 'tunel-1', title: 'Túnel · Acto 1', file: 'levels/tunel-1.tmj' },
  { id: 'tunel-2', title: 'Túnel · Acto 2', file: 'levels/tunel-2.tmj', outro: 'tunelEnd' },
  { id: 'centro-1', title: 'Centro · Acto 1', file: 'levels/centro-1.tmj' },
  { id: 'centro-2', title: 'Centro · Acto 2', file: 'levels/centro-2.tmj', outro: 'centroEnd' },
  { id: 'techos-1', title: 'Techos · Acto 1', file: 'levels/techos-1.tmj' },
  { id: 'techos-2', title: 'Techos · Acto 2', file: 'levels/techos-2.tmj', outro: 'techosEnd' },
  { id: 'vicoer-1', title: 'Vicoer · Acto 1', file: 'levels/vicoer-1.tmj' },
  { id: 'vicoer-2', title: 'Vicoer · Acto 2', file: 'levels/vicoer-2.tmj', outro: 'vicoerEnd' },
  { id: 'casa-1', title: 'Casa · Acto único', file: 'levels/casa-1.tmj', outro: 'casaEnd', ending: true },
  { id: 'sandbox', title: 'Sandbox', file: null },
];

export const FIRST_LEVEL = FIRST.id;
export const SANDBOX_LEVEL = 'sandbox';
export const TUTORIAL_LEVEL = TUTORIAL.id;
/** El último acto: terminarlo es terminar el juego. */
export const FINAL_ACT = 'casa-1';

/** Zonas del juego, en orden (GDD §6). Las que todavía no tienen actos se ven bloqueadas en el menú. */
export interface ZoneEntry {
  id: string;
  name: string;
  acts: readonly string[];
}

export const ZONES: readonly ZoneEntry[] = [
  { id: 'costanera', name: 'Costanera', acts: ['costanera-1', 'costanera-2'] },
  { id: 'barrancas', name: 'Barrancas', acts: ['barrancas-1', 'barrancas-2'] },
  { id: 'tunel', name: 'Túnel', acts: ['tunel-1', 'tunel-2'] },
  { id: 'centro', name: 'Centro', acts: ['centro-1', 'centro-2'] },
  { id: 'techos', name: 'Techos', acts: ['techos-1', 'techos-2'] },
  { id: 'vicoer', name: 'Vicoer', acts: ['vicoer-1', 'vicoer-2'] },
  { id: 'casa', name: 'Casa', acts: ['casa-1'] },
];

/** Todos los actos jugables en orden (para desbloquear el siguiente). */
export const ACT_ORDER: readonly string[] = ZONES.flatMap((z) => z.acts);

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

/** "Jugar": la primera vez arranca por el tutorial; después, directo al primer acto. */
export function firstPlay(cleared: readonly string[]): string {
  return cleared.includes(TUTORIAL_LEVEL) ? FIRST_LEVEL : TUTORIAL_LEVEL;
}
