/**
 * Controles táctiles: dónde va cada botón en la pantalla y qué acciones da cada dedo. Puro (sin
 * DOM): recibe el tamaño de la ventana y los puntos tocados, en píxeles de la ventana.
 */
import { emptyFlags, type ActionFlags } from './actions';

export type TouchControl = 'stick' | 'jump' | 'pause';

export interface Circle {
  x: number;
  y: number;
  r: number;
}

export interface TouchLayout {
  /** Lugar de reposo del analógico (donde se dibuja cuando nadie lo toca). */
  stick: Circle;
  jump: Circle;
  pause: Circle;
  width: number;
  height: number;
}

/** Tamaños relativos al lado más corto de la ventana (en un celular acostado, el alto). */
export const TOUCH = {
  /** Radio del aro del analógico y del botón de saltar. */
  stickRadius: 0.2,
  jumpRadius: 0.13,
  pauseRadius: 0.055,
  /** Margen desde los bordes. */
  margin: 0.05,
  /**
   * Tope en píxeles CSS del analógico y el margen: el pulgar mide lo mismo en un celular que en una
   * tablet, así que en pantallas grandes los botones no siguen creciendo (los demás, en proporción).
   */
  maxStickRadius: 78,
  maxMargin: 20,
  /** Parte de la pantalla (desde la izquierda) que maneja el analógico; el resto, saltar. */
  stickZone: 0.5,
  /** Perilla cerca del centro: sin dirección (parte del radio). */
  deadzone: 0.3,
  /** Radio de la perilla (parte del aro). */
  knob: 0.45,
  /** Un dedo que empieza un poco afuera del botón de pausa igual lo toma (parte del radio). */
  grab: 1.35,
  /** Mitad del ángulo de cada dirección: con 67,5° las diagonales dan dos direcciones. */
  sector: 67.5,
} as const;

export function touchLayout(width: number, height: number): TouchLayout {
  // Unidad = el alto de un celular acostado; más grande que eso, no crece.
  const u = Math.min(width, height, TOUCH.maxStickRadius / TOUCH.stickRadius);
  const m = Math.min(TOUCH.margin * u, TOUCH.maxMargin);
  const dr = TOUCH.stickRadius * u;
  const jr = TOUCH.jumpRadius * u;
  const pr = TOUCH.pauseRadius * u;
  return {
    stick: { x: m + dr, y: height - m - dr, r: dr },
    jump: { x: width - m - jr * 1.2, y: height - m - jr * 1.4, r: jr },
    pause: { x: width - m - pr, y: m + pr, r: pr },
    width,
    height,
  };
}

const dist = (c: Circle, x: number, y: number) => Math.hypot(x - c.x, y - c.y);

/** El control que toma un dedo que apoya en (x, y): pausa en su botón; si no, según la mitad. */
export function controlAt(layout: TouchLayout, x: number, y: number): TouchControl | null {
  if (dist(layout.pause, x, y) <= layout.pause.r * TOUCH.grab) return 'pause';
  // La pantalla se parte en dos: a la izquierda el analógico (flotante), a la derecha saltar.
  return x < layout.width * TOUCH.stickZone ? 'stick' : 'jump';
}

/** Un dedo apoyado: dónde está, qué control tomó al apoyar y (analógico) el centro del aro. */
export interface TouchPoint {
  x: number;
  y: number;
  control: TouchControl | null;
  /** Centro del aro del analógico para este dedo. */
  ox: number;
  oy: number;
}

/**
 * Dedo nuevo. Si apoya sobre el aro en reposo, el aro se queda ahí (empujar el borde ya da
 * dirección); si apoya en otro lado de la zona izquierda, el aro aparece debajo del dedo.
 */
export function touchStart(layout: TouchLayout, x: number, y: number): TouchPoint {
  const control = controlAt(layout, x, y);
  const onRest = control === 'stick' && dist(layout.stick, x, y) <= layout.stick.r;
  return { x, y, control, ox: onRest ? layout.stick.x : x, oy: onRest ? layout.stick.y : y };
}

/** Dedo que se mueve. Si se pasa del aro, el aro lo sigue (así cambiar de lado es inmediato). */
export function touchMove(layout: TouchLayout, p: TouchPoint, x: number, y: number): void {
  p.x = x;
  p.y = y;
  if (p.control !== 'stick') return;
  const r = layout.stick.r;
  const d = Math.hypot(x - p.ox, y - p.oy);
  if (d <= r) return;
  p.ox = x - ((x - p.ox) * r) / d;
  p.oy = y - ((y - p.oy) * r) / d;
}

/** Desplazamiento de la perilla desde el centro del aro, sin pasarse del borde (para dibujar). */
export function knobOffset(r: number, p: TouchPoint): { dx: number; dy: number } {
  const dx = p.x - p.ox;
  const dy = p.y - p.oy;
  const d = Math.hypot(dx, dy);
  return d <= r ? { dx, dy } : { dx: (dx * r) / d, dy: (dy * r) / d };
}

/** Direcciones del analógico: ángulo de la perilla desde el centro, con zona muerta. */
export function stickDirections(r: number, dx: number, dy: number, out: ActionFlags): void {
  if (Math.hypot(dx, dy) < r * TOUCH.deadzone) return;
  // Grados antihorarios, 0 = derecha (y de pantalla para abajo, por eso -dy).
  const a = (Math.atan2(-dy, dx) * 180) / Math.PI;
  const near = (target: number) => Math.abs(((a - target + 540) % 360) - 180) <= TOUCH.sector;
  if (near(0)) out.right = true;
  if (near(90)) out.up = true;
  if (near(180)) out.left = true;
  if (near(270)) out.down = true;
}

/** Acciones mantenidas por todos los dedos. Un dedo sigue con su control aunque se deslice afuera. */
export function touchActions(layout: TouchLayout, points: Iterable<TouchPoint>): ActionFlags {
  const out = emptyFlags();
  for (const p of points) {
    if (p.control === 'stick') stickDirections(layout.stick.r, p.x - p.ox, p.y - p.oy, out);
    else if (p.control === 'jump') out.jump = true;
    else if (p.control === 'pause') out.pause = true;
  }
  return out;
}
