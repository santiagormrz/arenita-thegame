/**
 * Recorridos de la etapa especial del globo: uno por ovillo, cada vez con más obstáculos.
 * Se arman con un generador pseudoaleatorio con semilla: siempre salen iguales.
 */
import { BALLOON } from './balloonConstants';

export interface CourseCroqueta {
  x: number;
  y: number;
}

export type HazardKind = 'bird' | 'cloud';

export interface CourseHazard {
  kind: HazardKind;
  x: number;
  y: number;
}

export interface Course {
  index: number;
  croquetas: CourseCroqueta[];
  hazards: CourseHazard[];
  /** Croquetas que hay que tener al final para ganar el ovillo. */
  quota: number;
}

/** Generador con semilla (mulberry32): números en [0, 1). */
export function seededRandom(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type Pattern = 'line' | 'arc' | 'wave' | 'column' | 'ring';
const PATTERNS: readonly Pattern[] = ['line', 'arc', 'wave', 'column', 'ring'];
/** Separación entre croquetas de una figura. */
const GAP = 18;
const SEGMENT = { start: 420, min: 230, max: 300, endMargin: 360 } as const;

function pattern(kind: Pattern, x: number, y: number, out: CourseCroqueta[]): number {
  const add = (dx: number, dy: number): void => {
    out.push({ x: Math.round(x + dx), y: Math.round(Math.max(BALLOON.minY, Math.min(BALLOON.maxY, y + dy))) });
  };
  switch (kind) {
    case 'line':
      for (let i = 0; i < 8; i++) add(i * GAP, 0);
      return 8 * GAP;
    case 'arc':
      for (let i = 0; i < 9; i++) add(i * GAP, -Math.sin((i / 8) * Math.PI) * 44);
      return 9 * GAP;
    case 'wave':
      for (let i = 0; i < 10; i++) add(i * GAP, Math.sin((i / 9) * Math.PI * 2) * 34);
      return 10 * GAP;
    case 'column':
      for (let k = 0; k < 2; k++) for (let i = 0; i < 5; i++) add(k * 60, (i - 2) * GAP);
      return 80;
    case 'ring':
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        add(30 + Math.cos(a) * 30, Math.sin(a) * 30);
      }
      return 70;
  }
}

/** Lo que hay que dejar libre entre el globo y un obstáculo para pasar al lado. */
const CLEARANCE = 10;

/**
 * Altura de un obstáculo que siempre se puede esquivar: en la mitad de arriba (el globo pasa
 * por abajo) o en la de abajo (pasa por arriba), nunca justo en el medio.
 */
export function hazardY(kind: HazardKind, side: number, t: number): number {
  const s = kind === 'bird' ? BALLOON.bird : BALLOON.cloud;
  const hh = s.halfHeight + (kind === 'bird' ? BALLOON.bird.wave : 0);
  const upper = { lo: BALLOON.minY - BALLOON.top + hh, hi: BALLOON.maxY - BALLOON.top - CLEARANCE * 2 - hh };
  const lower = { lo: BALLOON.minY + BALLOON.bottom + CLEARANCE * 2 + hh, hi: BALLOON.maxY + BALLOON.bottom - hh };
  const r = side < 0.5 ? upper : lower;
  return Math.round(r.lo + t * Math.max(0, r.hi - r.lo));
}

/** El recorrido del ovillo `index` (0 a 6). */
export function buildCourse(index: number): Course {
  const i = Math.max(0, Math.min(BALLOON.ovillos - 1, Math.floor(index)));
  const rand = seededRandom(0x0a11 + i * 7919);
  const croquetas: CourseCroqueta[] = [];
  const hazards: CourseHazard[] = [];
  const hazardChance = 0.35 + i * 0.08;
  const mid = (BALLOON.minY + BALLOON.maxY) / 2;
  const span = (BALLOON.maxY - BALLOON.minY) / 2 - 30;
  let x = SEGMENT.start;
  while (x < BALLOON.courseLength - SEGMENT.endMargin) {
    const kind = PATTERNS[Math.floor(rand() * PATTERNS.length)] ?? 'line';
    const y = mid + (rand() * 2 - 1) * span;
    const width = pattern(kind, x, y, croquetas);
    const gap = SEGMENT.min + rand() * (SEGMENT.max - SEGMENT.min);
    // Un obstáculo en el hueco entre dos figuras: hay que pasar por arriba o por abajo.
    if (rand() < hazardChance) {
      const bird = rand() < 0.5 + i * 0.04;
      // Los pájaros vuelan hacia la izquierda: se ubican más adelante para que crucen el hueco.
      const hx = x + width + gap * (bird ? 0.9 : 0.5);
      const hy = hazardY(bird ? 'bird' : 'cloud', rand(), rand());
      hazards.push({ kind: bird ? 'bird' : 'cloud', x: Math.round(hx), y: Math.round(hy) });
    }
    x += width + gap;
  }
  const quota = Math.round(croquetas.length * (BALLOON.quotaBase + BALLOON.quotaStep * i));
  return { index: i, croquetas, hazards, quota };
}
