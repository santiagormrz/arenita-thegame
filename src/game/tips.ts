/**
 * Consejos del tutorial: carteles que detienen el juego al llegar a un tramo del nivel, hasta que
 * el jugador los cierra. Puro (sin Phaser): el texto se arma con las teclas que tenga el jugador.
 */
import type { Action } from '../core/input/actions';
import { keyLabel } from '../core/input/keyNames';

/** Un consejo del nivel (objeto `consejo` de Tiled): sale al llegar al borde izquierdo, `x0`. */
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
  correr: '{left} y {right} para correr: Arenita agarra\nvelocidad de a poco. {pause} pone pausa.',
  saltar: '{jump} para saltar.\nMantenelo apretado para llegar más alto.',
  croquetas: 'Juntá croquetas. Si te lastiman se te caen,\npero mientras tengas alguna no perdés una vida.',
  enemigo: 'Caele encima a los robots para romperlos.\nSi los tocás caminando, te lastiman.',
  bolita: 'Corriendo, apretá {down} y te hacés bolita.\nRodando rompés todo lo que tocás.',
  carga: 'Quieta, mantené {down} y tocá {jump}.\nSoltá {down} y salís disparada.',
  objetos: 'Rompé las cajas para llevarte lo que tienen.\nLos resortes te tiran por el aire.',
  tazon: 'Al pasar por un tazón se llena:\nsi te pasa algo, volvés desde ahí.',
  alaska: 'Alaska te sigue y le ladra a los robots.\nCon otro joystick la maneja un segundo jugador.',
  santi: 'Llegá a Santi, que te espera con el tazón.\n¡Si llegás con 50 croquetas hay sorpresa!',
};

/** Teclas de cada acción (códigos `KeyboardEvent.code`). */
export type KeyMap = Readonly<Record<Action, readonly string[]>>;

/** Direcciones: la primera tecla ("ABAJO"); los botones, hasta dos ("Z o ESPACIO"). */
const DIRECTIONS: readonly Action[] = ['left', 'right', 'up', 'down'];

function keysText(action: Action, codes: readonly string[] | undefined): string {
  if (!codes || codes.length === 0) return '-';
  return codes.slice(0, DIRECTIONS.includes(action) ? 1 : 2).map(keyLabel).join(' o ');
}

/** Con controles táctiles: los botones en pantalla en vez de teclas. */
const TOUCH_LABELS: Readonly<Record<Action, string>> = { left: '←', right: '→', up: '↑', down: '↓', jump: 'Saltar', pause: 'II' };
/** Consejos que se dicen distinto en el celular. */
const TOUCH_TEXTS: Readonly<Record<string, string>> = {
  saltar: 'Tocá Saltar para saltar.\nMantenelo apretado para llegar más alto.',
};

/** El texto de un consejo con las teclas del jugador (o los botones táctiles, con `touch`). */
export function tipText(id: string, keys: KeyMap, touch = false): string {
  const raw = (touch ? TOUCH_TEXTS[id] : undefined) ?? TIP_TEXTS[id] ?? id;
  return raw.replace(/\{(left|right|up|down|jump|pause)\}/g, (_, a: Action) => (touch ? TOUCH_LABELS[a] : keysText(a, keys[a])));
}

/** Aviso para cerrar un cartel, con la tecla de saltar (Espacio si está entre las teclas). */
export function tipHint(keys: KeyMap, touch = false): string {
  if (touch) return 'Tocá Saltar para continuar';
  const jump = keys.jump;
  const key = jump.includes('Space') ? 'Space' : jump[0];
  return `Presioná ${key ? keyLabel(key) : 'Saltar'} para continuar`;
}

/** Frames antes de poder cerrar un cartel (para no saltearlo sin querer con el mismo salto). */
export const TIP_MIN_FRAMES = 30;

/**
 * Carteles del tutorial: al llegar al principio de un tramo, su consejo aparece y el juego se
 * detiene hasta que el jugador lo cierra (con Saltar, pasado un instante). Cada consejo sale una
 * sola vez, en orden; si se cruzan varios de golpe, salen de a uno.
 */
export class TipPrompt {
  private next = 0;
  private open: TipSpec | null = null;
  private shownFor = 0;

  constructor(private readonly tips: readonly TipSpec[]) {}

  /** El consejo en pantalla (con el juego detenido), o null. */
  get current(): TipSpec | null {
    return this.open;
  }

  /** Ya se puede cerrar (para mostrar el aviso de "seguir"). */
  get canClose(): boolean {
    return this.open !== null && this.shownFor >= TIP_MIN_FRAMES;
  }

  /**
   * Un paso con Arenita en `x`; `confirm` = apretó Saltar. Devuelve 'opened' o 'closed' si
   * cambió algo (para el sonido).
   */
  step(x: number, confirm: boolean): 'opened' | 'closed' | null {
    if (this.open) {
      this.shownFor++;
      if (confirm && this.shownFor > TIP_MIN_FRAMES) {
        this.open = null;
        return 'closed';
      }
      return null;
    }
    const tip = this.tips[this.next];
    if (tip && x >= tip.x0) {
      this.next++;
      this.open = tip;
      this.shownFor = 0;
      return 'opened';
    }
    return null;
  }
}
