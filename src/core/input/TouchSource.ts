import { ACTIONS, emptyFlags, type ActionFlags } from './actions';
import { touchActions, touchLayout, touchMove, touchStart, type TouchLayout, type TouchPoint } from './touchLayout';

/**
 * Dedos sobre la pantalla (Pointer Events de tipo touch). Cada dedo toma el control donde apoyó
 * (analógico, saltar o pausa) y lo sigue manejando aunque se deslice. Como con el teclado, un toque
 * que empieza y termina entre dos pasos se reporta igual durante un paso.
 */
export class TouchSource {
  private readonly points = new Map<number, TouchPoint>();
  private tapped: ActionFlags = emptyFlags();
  private readonly listeners: [EventTarget, string, EventListener][] = [];
  private readonly changeHandlers: (() => void)[] = [];
  private readonly releaseHandlers: (() => void)[] = [];
  /** Ya se tocó la pantalla alguna vez (para mostrar textos de celular). */
  used = false;

  constructor(
    target: EventTarget,
    private readonly size: () => { width: number; height: number },
  ) {
    const opts: AddEventListenerOptions = { passive: false };
    this.listen(target, 'pointerdown', (e) => this.onDown(e), opts);
    this.listen(target, 'pointermove', (e) => this.onMove(e), opts);
    this.listen(target, 'pointerup', (e) => this.onUp(e), opts);
    this.listen(target, 'pointercancel', (e) => this.onUp(e), opts);
    this.listen(target, 'blur', () => this.clear());
  }

  get layout(): TouchLayout {
    const { width, height } = this.size();
    return touchLayout(width, height);
  }

  /** Acciones mantenidas en este paso. Consume los toques rápidos pendientes. */
  poll(): ActionFlags {
    const held = touchActions(this.layout, this.points.values());
    for (const a of ACTIONS) if (this.tapped[a]) held[a] = true;
    this.tapped = emptyFlags();
    return held;
  }

  /** Lo que se ve apretado ahora (para dibujar los botones). */
  pressed(): ActionFlags {
    return touchActions(this.layout, this.points.values());
  }

  /** El dedo que maneja el analógico, si hay (para dibujar la perilla). */
  stickTouch(): TouchPoint | null {
    for (const p of this.points.values()) if (p.control === 'stick') return p;
    return null;
  }

  /** Avisa cuando cambian los dedos (para redibujar). */
  onChange(fn: () => void): void {
    this.changeHandlers.push(fn);
  }

  /**
   * Avisa al levantar un dedo, dentro del gesto. En el celular, la pantalla completa solo se puede
   * pedir acá: al apoyar el dedo el navegador todavía no lo cuenta como gesto del usuario.
   */
  onRelease(fn: () => void): void {
    this.releaseHandlers.push(fn);
  }

  clear(): void {
    this.points.clear();
    this.tapped = emptyFlags();
    this.changed();
  }

  destroy(): void {
    for (const [target, type, fn] of this.listeners) target.removeEventListener(type, fn);
    this.listeners.length = 0;
    this.clear();
  }

  private onDown(e: Event): void {
    const p = touchOf(e);
    if (!p) return;
    e.preventDefault();
    this.used = true;
    const layout = this.layout;
    const point = touchStart(layout, p.x, p.y);
    this.points.set(p.id, point);
    const now = touchActions(layout, [point]);
    for (const a of ACTIONS) if (now[a]) this.tapped[a] = true;
    this.changed();
  }

  private onMove(e: Event): void {
    const p = touchOf(e);
    const point = p ? this.points.get(p.id) : undefined;
    if (!p || !point) return;
    e.preventDefault();
    const layout = this.layout;
    touchMove(layout, point, p.x, p.y);
    // Un movimiento rápido entre dos pasos también cuenta.
    const now = touchActions(layout, [point]);
    for (const a of ACTIONS) if (now[a]) this.tapped[a] = true;
    this.changed();
  }

  private onUp(e: Event): void {
    const p = touchOf(e);
    if (!p) return;
    e.preventDefault();
    this.points.delete(p.id);
    this.changed();
    if (e.type === 'pointerup') for (const fn of this.releaseHandlers) fn();
  }

  private changed(): void {
    for (const fn of this.changeHandlers) fn();
  }

  private listen(target: EventTarget, type: string, fn: (e: Event) => void, opts?: AddEventListenerOptions): void {
    target.addEventListener(type, fn, opts);
    this.listeners.push([target, type, fn]);
  }
}

/** Solo dedos (y lápiz): el mouse sigue siendo del navegador. */
function touchOf(e: Event): { id: number; x: number; y: number } | null {
  const pe = e as Partial<PointerEvent>;
  if (pe.pointerType !== 'touch' && pe.pointerType !== 'pen') return null;
  if (typeof pe.pointerId !== 'number' || typeof pe.clientX !== 'number' || typeof pe.clientY !== 'number') return null;
  return { id: pe.pointerId, x: pe.clientX, y: pe.clientY };
}
