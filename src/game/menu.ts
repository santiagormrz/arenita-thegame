/**
 * Modelo de un menú vertical (puro): renglones de acción, deslizadores y casillas, con un
 * cursor que salta los renglones desactivados. La escena le pasa los flancos de la entrada y
 * dibuja con `MenuView`.
 */

export type MenuItem =
  | { kind: 'action'; id: string; label: string; disabled?: boolean; detail?: string }
  | { kind: 'slider'; id: string; label: string; value: number; max: number }
  | { kind: 'toggle'; id: string; label: string; value: boolean };

export type MenuEvent = { type: 'select'; id: string } | { type: 'change'; id: string; value: number | boolean };

/** Flancos de este paso. */
export interface MenuInput {
  up: boolean;
  down: boolean;
  left: boolean;
  right: boolean;
  confirm: boolean;
}

export const NO_MENU_INPUT: MenuInput = { up: false, down: false, left: false, right: false, confirm: false };

export class Menu {
  cursor = 0;

  constructor(
    readonly title: string,
    public items: MenuItem[],
  ) {
    this.cursor = this.nextEnabled(0, 1, true);
  }

  get current(): MenuItem | undefined {
    return this.items[this.cursor];
  }

  /** Pone el cursor en el renglón `id` (si existe y está activo). */
  focus(id: string): void {
    const i = this.items.findIndex((it) => it.id === id && !isDisabled(it));
    if (i >= 0) this.cursor = i;
  }

  /** Cambia un renglón conservando la posición del cursor. */
  update(id: string, patch: Partial<MenuItem>): void {
    const i = this.items.findIndex((it) => it.id === id);
    const it = this.items[i];
    if (it) this.items[i] = { ...it, ...patch } as MenuItem;
  }

  step(input: MenuInput): MenuEvent[] {
    const out: MenuEvent[] = [];
    if (input.up) this.cursor = this.nextEnabled(this.cursor - 1, -1, false);
    if (input.down) this.cursor = this.nextEnabled(this.cursor + 1, 1, false);
    const it = this.current;
    if (!it || isDisabled(it)) return out;
    const dir = (input.right ? 1 : 0) - (input.left ? 1 : 0);
    if (it.kind === 'slider') {
      const value = Math.max(0, Math.min(it.max, it.value + dir));
      if (value !== it.value) {
        it.value = value;
        out.push({ type: 'change', id: it.id, value });
      }
    } else if (it.kind === 'toggle' && (dir !== 0 || input.confirm)) {
      it.value = !it.value;
      out.push({ type: 'change', id: it.id, value: it.value });
    } else if (it.kind === 'action' && input.confirm) {
      out.push({ type: 'select', id: it.id });
    }
    return out;
  }

  /** El primer renglón activo desde `from` en dirección `dir` (dando la vuelta). */
  private nextEnabled(from: number, dir: 1 | -1, includeFrom: boolean): number {
    const n = this.items.length;
    if (n === 0) return 0;
    for (let k = 0; k < n; k++) {
      const i = (((from + dir * k) % n) + n) % n;
      const it = this.items[i];
      if (it && !isDisabled(it)) return i;
    }
    return includeFrom ? from : this.cursor;
  }
}

function isDisabled(it: MenuItem): boolean {
  return it.kind === 'action' && it.disabled === true;
}

/** Repetición al mantener una dirección: primero espera, después repite (frames). */
export const MENU_REPEAT = { delay: 18, every: 5 } as const;

type Dir = 'up' | 'down' | 'left' | 'right';
const DIRS: readonly Dir[] = ['up', 'down', 'left', 'right'];

/** Convierte las direcciones mantenidas en flancos con repetición (para recorrer menús largos). */
export class MenuRepeat {
  private readonly held: Record<Dir, number> = { up: 0, down: 0, left: 0, right: 0 };

  step(down: Readonly<Record<Dir, boolean>>, confirm: boolean): MenuInput {
    const out: MenuInput = { ...NO_MENU_INPUT, confirm };
    for (const d of DIRS) {
      this.held[d] = down[d] ? this.held[d] + 1 : 0;
      const t = this.held[d];
      out[d] = t === 1 || (t > MENU_REPEAT.delay && (t - MENU_REPEAT.delay) % MENU_REPEAT.every === 0);
    }
    return out;
  }

  reset(): void {
    for (const d of DIRS) this.held[d] = 0;
  }
}
