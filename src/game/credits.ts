/** Créditos del final: qué dice cada renglón y cómo sube la lista (lógica pura). */

export type CreditKind = 'title' | 'head' | 'name' | 'gap';

export interface CreditLine {
  kind: CreditKind;
  text: string;
}

const t = (text: string): CreditLine => ({ kind: 'title', text });
const h = (text: string): CreditLine => ({ kind: 'head', text });
const n = (text: string): CreditLine => ({ kind: 'name', text });
const gap: CreditLine = { kind: 'gap', text: '' };

export const CREDITS: readonly CreditLine[] = [
  t('Arenita y Alaska, vuelta a casa'),
  gap,
  h('Protagonistas'),
  n('Arenita, la gata'),
  n('Alaska, la perra'),
  n('Santi, su humano'),
  gap,
  h('Villanos'),
  n('La Aspiradora'),
  n('El Jefe de la banda'),
  n('El Flaco, el Gordo y el Tirador'),
  n('Las mini aspiradoras'),
  gap,
  h('El camino a casa'),
  n('Costanera'),
  n('Barrancas'),
  n('Túnel'),
  n('Centro'),
  n('Techos'),
  n('Vicoer'),
  n('Casa'),
  gap,
  h('Idea'),
  n('Santi'),
  gap,
  h('Arte, música y programación'),
  n('Todo dibujado y sintetizado por código'),
  n('Desarrollado con Claude Code'),
  gap,
  h('Hecho con'),
  n('Phaser, TypeScript y Vite'),
  gap,
  h('Hecho en'),
  n('Paraná, Entre Ríos'),
  gap,
  gap,
  t('¡Gracias por jugar!'),
];

export const CREDITS_LAYOUT = {
  /** Alto de cada tipo de renglón (px). */
  height: { title: 28, head: 18, name: 13, gap: 18 } as Readonly<Record<CreditKind, number>>,
  /** Lo que sube por paso (px/frame), normal y apretando salto. */
  speed: 0.32,
  fastSpeed: 2.4,
} as const;

/** Y de cada renglón dentro de la lista (desde arriba). */
export function creditOffsets(lines: readonly CreditLine[]): number[] {
  const out: number[] = [];
  let y = 0;
  for (const l of lines) {
    out.push(y);
    y += CREDITS_LAYOUT.height[l.kind];
  }
  return out;
}

/**
 * La lista arranca debajo de la pantalla y sube hasta que el último renglón queda en el medio;
 * ahí se queda (`done`).
 */
export class CreditsRoll {
  /** Cuánto subió la lista (px). */
  scroll = 0;
  readonly end: number;
  private readonly offsets: number[];

  constructor(
    readonly lines: readonly CreditLine[],
    readonly screenHeight: number,
  ) {
    this.offsets = creditOffsets(lines);
    const last = this.offsets[this.offsets.length - 1] ?? 0;
    this.end = screenHeight + last - screenHeight / 2;
  }

  get done(): boolean {
    return this.scroll >= this.end;
  }

  step(fast: boolean): void {
    this.scroll = Math.min(this.end, this.scroll + (fast ? CREDITS_LAYOUT.fastSpeed : CREDITS_LAYOUT.speed));
  }

  /** Y en pantalla del renglón i. */
  lineY(i: number): number {
    return this.screenHeight + (this.offsets[i] ?? 0) - this.scroll;
  }
}
