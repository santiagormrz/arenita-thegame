/**
 * Lleva registro de las teclas apretadas (por `KeyboardEvent.code`).
 * Un toque que empieza y termina entre dos pasos de simulación se reporta igual
 * como mantenido durante un paso, así nunca se pierde.
 */
export class KeyboardSource {
  private readonly down = new Set<string>();
  private readonly tapped = new Set<string>();
  private readonly listeners: [EventTarget, string, EventListener][] = [];

  /**
   * @param target   donde escuchar keydown/keyup (normalmente `window`).
   * @param shouldPreventDefault códigos cuyo comportamiento del navegador se bloquea (scroll con flechas, F1, etc.).
   */
  constructor(
    target: EventTarget,
    private readonly shouldPreventDefault: (code: string) => boolean = () => false,
  ) {
    this.listen(target, 'keydown', (e) => this.onKeyDown(e));
    this.listen(target, 'keyup', (e) => this.onKeyUp(e));
    this.listen(target, 'blur', () => this.clear());
  }

  /** Teclas a considerar mantenidas en este paso. Consume los toques rápidos pendientes. */
  poll(): ReadonlySet<string> {
    const result = new Set(this.down);
    for (const code of this.tapped) result.add(code);
    this.tapped.clear();
    return result;
  }

  isDown(code: string): boolean {
    return this.down.has(code);
  }

  clear(): void {
    this.down.clear();
    this.tapped.clear();
  }

  destroy(): void {
    for (const [target, type, fn] of this.listeners) target.removeEventListener(type, fn);
    this.listeners.length = 0;
    this.clear();
  }

  private onKeyDown(e: Event): void {
    const code = codeOf(e);
    if (!code) return;
    if (this.shouldPreventDefault(code)) e.preventDefault();
    if ((e as Partial<KeyboardEvent>).repeat) return;
    this.down.add(code);
    this.tapped.add(code);
  }

  private onKeyUp(e: Event): void {
    const code = codeOf(e);
    if (!code) return;
    if (this.shouldPreventDefault(code)) e.preventDefault();
    this.down.delete(code);
  }

  private listen(target: EventTarget, type: string, fn: (e: Event) => void): void {
    target.addEventListener(type, fn);
    this.listeners.push([target, type, fn]);
  }
}

function codeOf(e: Event): string | null {
  const code = (e as Partial<KeyboardEvent>).code;
  return typeof code === 'string' && code.length > 0 ? code : null;
}
