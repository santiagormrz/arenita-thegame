/**
 * Partículas del ambiente: lo que flota en el aire según la zona (pétalos de lapacho, hojas,
 * polvo del túnel, luciérnagas, panaderos, motas al sol). Viven en el mundo alrededor de la
 * cámara: lo que sale por un borde vuelve a entrar por el otro. Puro y con semilla.
 */

export type ParticleKind = 'petal' | 'leaf' | 'dust' | 'firefly' | 'seed' | 'mote';

export interface ParticleStyle {
  /** Cuántas hay a la vez en la pantalla. */
  count: number;
  colors: readonly number[];
  /** Tamaño en px (mín, máx). */
  size: readonly [number, number];
  /** Velocidad base (px/frame) y cuánto varía cada una. */
  vx: number;
  vy: number;
  spread: number;
  /** Vaivén de lado a lado: amplitud (px/frame) y velocidad (rad/frame). */
  sway: number;
  swaySpeed: number;
  alpha: number;
  /** Titila suave (luciérnagas). */
  pulse: boolean;
  /** Radio del resplandor que suma luz alrededor (px; 0 = sin resplandor). */
  halo: number;
}

export const PARTICLE_STYLES: Readonly<Record<ParticleKind, ParticleStyle>> = {
  petal: { count: 18, colors: [0xf6a6c8, 0xffc8dc, 0xe888b0], size: [1, 2], vx: -0.25, vy: 0.35, spread: 0.2, sway: 0.35, swaySpeed: 0.04, alpha: 0.95, pulse: false, halo: 0 },
  leaf: { count: 14, colors: [0x7aa83e, 0xc8a040, 0x5e8a34, 0xd8b050], size: [1, 2], vx: -0.3, vy: 0.45, spread: 0.25, sway: 0.5, swaySpeed: 0.035, alpha: 0.95, pulse: false, halo: 0 },
  dust: { count: 26, colors: [0xd8d0c0, 0xb8b4c0], size: [1, 1], vx: 0.04, vy: -0.03, spread: 0.08, sway: 0.08, swaySpeed: 0.02, alpha: 0.45, pulse: false, halo: 0 },
  firefly: { count: 16, colors: [0xfff080, 0xd8ff70], size: [1, 1], vx: 0, vy: -0.05, spread: 0.18, sway: 0.25, swaySpeed: 0.03, alpha: 1, pulse: true, halo: 5 },
  seed: { count: 12, colors: [0xfafaf2, 0xece8dc], size: [1, 2], vx: 0.35, vy: -0.06, spread: 0.15, sway: 0.3, swaySpeed: 0.025, alpha: 0.9, pulse: false, halo: 0 },
  mote: { count: 22, colors: [0xffe8b0, 0xfff4d8], size: [1, 1], vx: 0.05, vy: 0.04, spread: 0.07, sway: 0.1, swaySpeed: 0.02, alpha: 0.55, pulse: false, halo: 2 },
};

/** Qué flota en cada zona. */
export const ZONE_PARTICLES: Readonly<Record<string, ParticleKind>> = {
  costanera: 'petal',
  barrancas: 'leaf',
  tunel: 'dust',
  centro: 'petal',
  techos: 'firefly',
  vicoer: 'seed',
  casa: 'mote',
};

export interface Mote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: number;
  phase: number;
  alpha: number;
}

export interface ParticleView {
  x: number;
  y: number;
  width: number;
  height: number;
}

/** Margen alrededor de la pantalla donde siguen vivas (px). */
const MARGIN = 24;

/** Generador chico y repetible (mulberry32). */
function rng(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class AmbientParticles {
  readonly items: Mote[] = [];
  readonly style: ParticleStyle;
  private readonly rand: () => number;
  private t = 0;

  constructor(
    readonly kind: ParticleKind,
    seed = 1,
  ) {
    this.style = PARTICLE_STYLES[kind];
    this.rand = rng(seed);
  }

  /** Avanza un paso. La primera vez las reparte por la pantalla. */
  step(view: ParticleView): void {
    const s = this.style;
    if (this.items.length === 0) for (let i = 0; i < s.count; i++) this.items.push(this.spawn(view));
    this.t++;
    const w = view.width + MARGIN * 2;
    const h = view.height + MARGIN * 2;
    for (const m of this.items) {
      m.x += m.vx + Math.sin(this.t * s.swaySpeed + m.phase) * s.sway;
      m.y += m.vy;
      // Vuelven a entrar por el otro lado, así siempre hay alrededor de la cámara.
      const left = view.x - MARGIN;
      const top = view.y - MARGIN;
      m.x = left + ((((m.x - left) % w) + w) % w);
      m.y = top + ((((m.y - top) % h) + h) % h);
      m.alpha = s.pulse ? s.alpha * (0.35 + 0.65 * (0.5 + 0.5 * Math.sin(this.t * 0.05 + m.phase * 3))) : s.alpha;
    }
  }

  private spawn(view: ParticleView): Mote {
    const s = this.style;
    const r = this.rand;
    return {
      x: view.x - MARGIN + r() * (view.width + MARGIN * 2),
      y: view.y - MARGIN + r() * (view.height + MARGIN * 2),
      vx: s.vx + (r() - 0.5) * 2 * s.spread,
      vy: s.vy + (r() - 0.5) * 2 * s.spread,
      size: s.size[0] + Math.floor(r() * (s.size[1] - s.size[0] + 1)),
      color: s.colors[Math.floor(r() * s.colors.length)] ?? 0xffffff,
      phase: r() * Math.PI * 2,
      alpha: s.alpha,
    };
  }
}
