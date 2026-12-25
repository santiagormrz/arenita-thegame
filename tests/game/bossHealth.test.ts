import { describe, expect, it } from 'vitest';
import { BOSS, FINAL } from '../../src/entities/bosses/bossConstants';
import { createBoss, type BossSpec } from '../../src/game/bossFight';
import { bossHealth } from '../../src/game/bossHealth';

const arena = { x0: 0, x1: 424, floor: 200 };

describe('barra de vida del jefe', () => {
  it('no se ve antes de la pelea; después muestra nombre, vida y total', () => {
    const b = createBoss({ kind: 'camion', ...arena });
    expect(bossHealth(null)).toBeNull();
    expect(bossHealth(b)).toBeNull();
    b.phase = 'fight';
    expect(bossHealth(b)).toEqual({ name: 'El camión robot', hp: BOSS.hp, max: BOSS.hp });
    b.hp = 2;
    expect(bossHealth(b)?.hp).toBe(2);
    b.phase = 'escape';
    expect(bossHealth(b)).toBeNull();
  });

  it('todos los jefes tienen nombre; el final tiene su propia vida', () => {
    const specs: BossSpec[] = [
      { kind: 'lancha', ...arena, surface: 220 },
      { kind: 'cortadora', ...arena, rise: 60 },
      ...(['camion', 'colectivo', 'tanque', 'plaza', 'final'] as const).map((kind) => ({ kind, ...arena })),
    ];
    for (const spec of specs) {
      const kind = spec.kind;
      const b = createBoss(spec);
      b.phase = 'fight';
      const h = bossHealth(b);
      expect(h?.name.length, kind).toBeGreaterThan(0);
      expect(h?.max, kind).toBe(kind === 'final' ? FINAL.hp : BOSS.hp);
      expect(b.hp, kind).toBe(h?.max);
    }
  });
});
