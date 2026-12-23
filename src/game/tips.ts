/**
 * Consejos del tutorial: carteles que aparecen arriba de la pantalla mientras Arenita pasa por
 * un tramo del nivel. Puro (sin Phaser): el texto se arma con las teclas que tenga el jugador.
 */
import type { Action } from '../core/input/actions';
import { keyLabel } from '../core/input/keyNames';

/** Un tramo del nivel con su consejo (objeto `consejo` de Tiled: el ancho del rectángulo). */
export interface TipSpec {
  x0: number;
  x1: number;
  /** Clave de `TIP_TEXTS`, o el texto mismo si no es una clave. */
  id: string;
}

/**
 * Textos de los consejos. `{left}`, `{right}`, `{down}`, `{jump}`, `{pause}` se cambian por las
 * teclas del jugador 1. `\n` corta el renglón (entran unos 50 caracteres por renglón).
 */
export const TIP_TEXTS: Readonly<Record<string, string>> = {
  correr: '{left} y {right} para correr.\nArenita agarra velocidad de a poco.',
  saltar: '{jump} para saltar.\nMantenelo apretado para llegar más alto.',
  croquetas: 'Juntá croquetas. Si te lastiman se te caen,\npero mientras tengas alguna no perdés una vida.',
  enemigo: 'Caele encima a los robots para romperlos.\nSi los tocás caminando, te lastiman.',
  bolita: 'Corriendo, apretá {down} y te hacés bolita.\nRodando rompés todo lo que tocás.',
  carga: 'Quieta, mantené {down} y tocá {jump}.\nSoltá {down} y salís disparada.',
  monitor: 'Rompé los monitores: croquetas, collar,\npantuflas veloces o una vida.',
  resorte: 'Los resortes te tiran por el aire.\nArriba hay croquetas.',
  tazon: 'Al pasar por un tazón se llena:\nsi te pasa algo, volvés desde ahí.',
  alaska: 'Alaska te sigue y le ladra a los robots.\nCon otro joystick la maneja un segundo jugador.',
  santi: 'Llegá a Santi, que te espera con el tazón.\n¡Si llegás con 50 croquetas hay sorpresa!',
  pausa: '{pause}: pausa, opciones y teclas.',
};

/** Teclas de cada acción (códigos `KeyboardEvent.code`). */
export type KeyMap = Readonly<Record<Action, readonly string[]>>;

/** Direcciones: la primera tecla ("ABAJO"); los botones, hasta dos ("Z o ESPACIO"). */
const DIRECTIONS: readonly Action[] = ['left', 'right', 'up', 'down'];

function keysText(action: Action, codes: readonly string[] | undefined): string {
  if (!codes || codes.length === 0) return '-';
  return codes.slice(0, DIRECTIONS.includes(action) ? 1 : 2).map(keyLabel).join(' o ');
}

/** El texto de un consejo con las teclas del jugador. */
export function tipText(id: string, keys: KeyMap): string {
  const raw = TIP_TEXTS[id] ?? id;
  return raw.replace(/\{(left|right|up|down|jump|pause)\}/g, (_, a: Action) => keysText(a, keys[a]));
}

/** El consejo del tramo donde está `x` (el primero que lo contenga), o null. */
export function activeTip(tips: readonly TipSpec[], x: number): TipSpec | null {
  return tips.find((t) => x >= t.x0 && x < t.x1) ?? null;
}
