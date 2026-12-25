import { describe, expect, it } from 'vitest';
import { AmbientParticles, PARTICLE_STYLES, ZONE_PARTICLES } from '../../../src/game/fx/ambientParticles';
import { ZONES } from '../../../src/levels/catalog';

const view = { x: 1000, y: 500, width: 424, height: 240 };
const inside = (p: AmbientParticles, v: typeof view): boolean => p.items.every((m) => m.x >= v.x - 24 && m.x <= v.x + v.width + 24 && m.y >= v.y - 24 && m.y <= v.y + v.height + 24);

describe('partículas del ambiente', () => {
  it('cada zona tiene las suyas', () => {
    for (const z of ZONES) expect(ZONE_PARTICLES[z.id], z.id).toBeDefined();
  });

  it('las reparte por la pantalla la primera vez y siguen alrededor de la cámara', () => {
    const p = new AmbientParticles('leaf', 3);
    p.step(view);
    expect(p.items).toHaveLength(PARTICLE_STYLES.leaf.count);
    expect(inside(p, view)).toBe(true);
    const moved = { ...view, x: view.x + 900, y: view.y - 300 };
    for (let i = 0; i < 300; i++) p.step(moved);
    expect(inside(p, moved)).toBe(true);
  });

  it('las hojas caen y los panaderos suben', () => {
    const fall = new AmbientParticles('leaf', 1);
    const rise = new AmbientParticles('seed', 1);
    fall.step(view);
    rise.step(view);
    const y0 = fall.items.map((m) => m.y);
    const r0 = rise.items.map((m) => m.y);
    for (let i = 0; i < 10; i++) {
      fall.step(view);
      rise.step(view);
    }
    const dy = (now: number[], before: number[]) => now.reduce((s, y, i) => s + (Math.abs(y - (before[i] ?? 0)) < 100 ? y - (before[i] ?? 0) : 0), 0);
    expect(dy(fall.items.map((m) => m.y), y0)).toBeGreaterThan(0);
    expect(dy(rise.items.map((m) => m.y), r0)).toBeLessThan(0);
  });

  it('con la misma semilla salen iguales; las luciérnagas titilan', () => {
    const a = new AmbientParticles('firefly', 7);
    const b = new AmbientParticles('firefly', 7);
    const alphas = new Set<number>();
    for (let i = 0; i < 60; i++) {
      a.step(view);
      b.step(view);
      alphas.add(Math.round((a.items[0]?.alpha ?? 0) * 100));
    }
    expect(a.items).toEqual(b.items);
    expect(alphas.size).toBeGreaterThan(5);
  });
});
