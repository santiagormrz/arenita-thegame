/**
 * Controles táctiles: dónde va cada botón en la pantalla y qué acciones da cada dedo. Puro (sin
 * DOM): recibe el tamaño de la ventana y los puntos tocados, en píxeles de la ventana.
 */
import { emptyFlags, type ActionFlags } from './actions';

export type TouchControl = 'dpad' | 'jump' | 'pause';

export interface Circle {
  x: number;
  y: number;
  r: number;
}

export interface TouchLayout {
  dpad: Circle;
  jump: Circle;
  pause: Circle;
}

/** Tamaños relativos al lado más corto de la ventana (en un celular acostado, el alto). */
export const TOUCH = {
  /** Radio de la cruz y del botón de saltar. */
  dpadRadius: 0.2,
  jumpRadius: 0.13,
  pauseRadius: 0.055,
  /** Margen desde los bordes. */
  margin: 0.05,
  /**
   * Tope en píxeles CSS de la cruz y el margen: el pulgar mide lo mismo en un celular que en una
   * tablet, así que en pantallas grandes los botones no siguen creciendo (los demás, en proporción).
   */
  maxDpadRadius: 78,
  maxMargin: 20,
  /** Centro de la cruz sin dirección (parte del radio). */
  deadzone: 0.28,
  /** Un dedo que empieza un poco afuera del botón igual lo toma (parte del radio). */
  grab: 1.35,
  /** Mitad del ángulo de cada dirección: con 67,5° las diagonales dan dos direcciones. */
  sector: 67.5,
} as const;

export function touchLayout(width: number, height: number): TouchLayout {
  // Unidad = el alto de un celular acostado; más grande que eso, no crece.
  const u = Math.min(width, height, TOUCH.maxDpadRadius / TOUCH.dpadRadius);
  const m = Math.min(TOUCH.margin * u, TOUCH.maxMargin);
  const dr = TOUCH.dpadRadius * u;
  const jr = TOUCH.jumpRadius * u;
  const pr = TOUCH.pauseRadius * u;
  return {
    dpad: { x: m + dr, y: height - m - dr, r: dr },
    jump: { x: width - m - jr * 1.2, y: height - m - jr * 1.4, r: jr },
    pause: { x: width - m - pr, y: m + pr, r: pr },
  };
}

const dist = (c: Circle, x: number, y: number) => Math.hypot(x - c.x, y - c.y);

/** El control que toma un dedo que apoya en (x, y), o null si cayó fuera de todos. */
export function controlAt(layout: TouchLayout, x: number, y: number): TouchControl | null {
  const hits = (['pause', 'jump', 'dpad'] as const).filter((k) => dist(layout[k], x, y) <= layout[k].r * TOUCH.grab);
  // Si toca dos (bordes ampliados), el más cercano en proporción a su tamaño.
  hits.sort((a, b) => dist(layout[a], x, y) / layout[a].r - dist(layout[b], x, y) / layout[b].r);
  return hits[0] ?? null;
}

/** Direcciones de la cruz para un dedo en (x, y): ángulo desde el centro, con zona muerta. */
export function dpadDirections(dpad: Circle, x: number, y: number, out: ActionFlags): void {
  const dx = x - dpad.x;
  const dy = y - dpad.y;
  if (Math.hypot(dx, dy) < dpad.r * TOUCH.deadzone) return;
  // Grados antihorarios, 0 = derecha (y de pantalla para abajo, por eso -dy).
  const a = (Math.atan2(-dy, dx) * 180) / Math.PI;
  const near = (target: number) => Math.abs(((a - target + 540) % 360) - 180) <= TOUCH.sector;
  if (near(0)) out.right = true;
  if (near(90)) out.up = true;
  if (near(180)) out.left = true;
  if (near(270)) out.down = true;
}

/** Un dedo apoyado: dónde está y qué control tomó al apoyar. */
export interface TouchPoint {
  x: number;
  y: number;
  control: TouchControl | null;
}

/** Acciones mantenidas por todos los dedos. Un dedo sigue con su control aunque se deslice afuera. */
export function touchActions(layout: TouchLayout, points: Iterable<TouchPoint>): ActionFlags {
  const out = emptyFlags();
  for (const p of points) {
    if (p.control === 'dpad') dpadDirections(layout.dpad, p.x, p.y, out);
    else if (p.control === 'jump') out.jump = true;
    else if (p.control === 'pause') out.pause = true;
  }
  return out;
}
