import type { PadSnapshot } from './resolve';

/** Algo parecido a `navigator.getGamepads` (inyectable para tests). */
export type GamepadProvider = () => readonly (Pick<Gamepad, 'buttons' | 'axes' | 'connected' | 'id'> | null)[];

/** Lee gamepads por sondeo, una vez por paso de simulación. */
export class GamepadSource {
  private snapshots: (PadSnapshot | null)[] = [];
  private ids: (string | null)[] = [];

  constructor(private readonly provider: GamepadProvider = browserProvider) {}

  poll(): void {
    let pads: ReturnType<GamepadProvider>;
    try {
      pads = this.provider();
    } catch {
      pads = [];
    }
    this.snapshots = [];
    this.ids = [];
    for (let i = 0; i < pads.length; i++) {
      const pad = pads[i];
      if (!pad || !pad.connected) {
        this.snapshots[i] = null;
        this.ids[i] = null;
        continue;
      }
      this.snapshots[i] = {
        buttons: Array.from(pad.buttons, (b) => b.pressed || b.value > 0.5),
        axes: Array.from(pad.axes),
      };
      this.ids[i] = pad.id;
    }
  }

  get(index: number | null): PadSnapshot | null {
    if (index === null) return null;
    return this.snapshots[index] ?? null;
  }

  /** Nombre del gamepad conectado en `index`, si hay. */
  id(index: number): string | null {
    return this.ids[index] ?? null;
  }

  connectedCount(): number {
    return this.snapshots.filter(Boolean).length;
  }
}

function browserProvider(): ReturnType<GamepadProvider> {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') return [];
  return navigator.getGamepads();
}
