import { ACTIONS, type Action } from '../core/input/actions';
import { defaultBindings, isReservedKey, rebindKeySafe } from '../core/input/bindings';
import { keysLabel } from '../core/input/keyNames';
import { services } from '../core/services';
import { Menu, type MenuEvent, type MenuInput } from '../game/menu';
import { VOLUME_STEPS } from '../game/save';

const ACTION_NAMES: Readonly<Record<Action, string>> = {
  left: 'Izquierda',
  right: 'Derecha',
  up: 'Arriba',
  down: 'Abajo',
  jump: 'Saltar',
  pause: 'Pausa / Aceptar',
};

/** Pasos sin leer el menú después de asignar una tecla (la tecla nueva no "confirma" de rebote). */
const CAPTURE_COOLDOWN = 12;
const CANCEL_KEY = 'Escape';

/**
 * Opciones (volúmenes, pantalla completa, reducir destellos, sacudir la pantalla) y remapeo de teclas del jugador 1.
 * Lo usan el título y la pausa. Escucha el teclado del navegador directamente para dos cosas que
 * necesitan el evento: leer la tecla nueva y pedir la pantalla completa (solo se puede desde un
 * evento del usuario).
 */
export class OptionsFlow {
  private stack: Menu[] = [];
  private capturing: Action | null = null;
  private cooldown = 0;
  private notice = '';
  private readonly onKeyDown = (e: KeyboardEvent): void => this.keyDown(e);

  /** `onChange`: avisa cada opción cambiada (p. ej. para que suene el volumen nuevo). */
  constructor(private readonly onChange: (e: MenuEvent) => void = () => undefined) {
    window.addEventListener('keydown', this.onKeyDown);
  }

  get open(): boolean {
    return this.stack.length > 0;
  }

  get menu(): Menu | null {
    return this.stack[this.stack.length - 1] ?? null;
  }

  get footer(): string {
    if (this.capturing) return 'Apretá una tecla (Esc cancela)';
    return this.notice;
  }

  start(): void {
    this.stack = [this.optionsMenu()];
    this.capturing = null;
    this.notice = '';
  }

  destroy(): void {
    window.removeEventListener('keydown', this.onKeyDown);
  }

  /** Un paso. Devuelve true cuando el jugador sale de las opciones. */
  step(input: MenuInput): boolean {
    const menu = this.menu;
    if (!menu) return true;
    this.syncFullscreen();
    if (this.capturing) return false;
    if (this.cooldown > 0) {
      this.cooldown--;
      return false;
    }
    for (const e of menu.step(input)) {
      if (this.handle(e)) {
        this.stack.pop();
        if (!this.open) return true;
      }
    }
    return false;
  }

  /** Devuelve true si hay que cerrar el menú de arriba. */
  private handle(e: MenuEvent): boolean {
    const { profile, input } = services();
    const opts = profile.data.options;
    if (e.type === 'change') {
      if (e.id === 'music' && typeof e.value === 'number') opts.music = e.value;
      else if (e.id === 'sfx' && typeof e.value === 'number') opts.sfx = e.value;
      else if (e.id === 'flashes' && typeof e.value === 'boolean') opts.reduceFlashes = e.value;
      else if (e.id === 'shake' && typeof e.value === 'boolean') opts.screenShake = e.value;
      else if (e.id === 'pixels' && typeof e.value === 'boolean') {
        opts.pixelPerfect = e.value;
        services().display.refresh();
      }
      else {
        // Con teclado, la pantalla completa se cambia en el evento de la tecla; con el dedo, al levantarlo.
        if (e.id === 'fullscreen' && typeof e.value === 'boolean' && services().touch.active()) services().fullscreen.want(e.value);
        return false;
      }
      profile.persist();
      this.onChange(e);
      return false;
    }
    if (e.id === 'back') return true;
    if (e.id === 'keys') {
      this.stack.push(this.keysMenu());
      this.notice = '';
      return false;
    }
    if (e.id === 'resetKeys') {
      input.players[0].bindings = defaultBindings(0);
      profile.data.keys = {};
      profile.persist();
      this.refreshKeys();
      this.notice = 'Teclas por defecto';
      return false;
    }
    const action = ACTIONS.find((a) => `key-${a}` === e.id);
    if (action) {
      this.capturing = action;
      this.notice = '';
    }
    return false;
  }

  private keyDown(e: KeyboardEvent): void {
    if (!this.open || e.repeat) return;
    const { input, profile, fullscreen } = services();
    if (this.capturing) {
      e.preventDefault();
      const action = this.capturing;
      if (e.code === CANCEL_KEY) {
        this.capturing = null;
      } else if (isReservedKey(e.code)) {
        this.notice = 'Esa tecla está reservada';
        return;
      } else {
        const player = input.players[0];
        player.bindings = rebindKeySafe(player.bindings, action, e.code);
        profile.data.keys = structuredClone(player.bindings.keys);
        profile.persist();
        this.capturing = null;
        this.notice = '';
        this.refreshKeys();
      }
      this.cooldown = CAPTURE_COOLDOWN;
      return;
    }
    // Pantalla completa: el pedido tiene que salir de este evento.
    if (this.menu?.current?.id !== 'fullscreen') return;
    const keys = input.players[0].bindings.keys;
    if ([...keys.jump, ...keys.pause, ...keys.left, ...keys.right].includes(e.code)) fullscreen.toggle();
  }

  private syncFullscreen(): void {
    const item = this.stack[0]?.items.find((it) => it.id === 'fullscreen');
    if (item?.kind === 'toggle') item.value = services().fullscreen.active();
  }

  private refreshKeys(): void {
    const menu = this.stack[1];
    const keys = services().input.players[0].bindings.keys;
    for (const a of ACTIONS) menu?.update(`key-${a}`, { detail: keysLabel(keys[a]) });
  }

  private optionsMenu(): Menu {
    const o = services().profile.data.options;
    return new Menu('Opciones', [
      { kind: 'slider', id: 'music', label: 'Música', value: o.music, max: VOLUME_STEPS },
      { kind: 'slider', id: 'sfx', label: 'Efectos', value: o.sfx, max: VOLUME_STEPS },
      { kind: 'toggle', id: 'fullscreen', label: 'Pantalla completa', value: services().fullscreen.active() },
      { kind: 'toggle', id: 'flashes', label: 'Reducir destellos', value: o.reduceFlashes },
      { kind: 'toggle', id: 'shake', label: 'Sacudir la pantalla', value: o.screenShake },
      { kind: 'toggle', id: 'pixels', label: 'Píxeles exactos (con bordes)', value: o.pixelPerfect },
      { kind: 'action', id: 'keys', label: 'Teclas' },
      { kind: 'action', id: 'back', label: 'Volver' },
    ]);
  }

  private keysMenu(): Menu {
    const keys = services().input.players[0].bindings.keys;
    return new Menu('Teclas', [
      ...ACTIONS.map((a) => ({ kind: 'action' as const, id: `key-${a}`, label: ACTION_NAMES[a], detail: keysLabel(keys[a]) })),
      { kind: 'action', id: 'resetKeys', label: 'Restaurar teclas' },
      { kind: 'action', id: 'back', label: 'Volver' },
    ]);
  }
}
