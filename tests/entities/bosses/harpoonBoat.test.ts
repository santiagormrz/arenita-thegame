import { describe, expect, it } from 'vitest';
import type { BossEvent } from '../../../src/entities/bosses/Boss';
import { BOSS, HARPOON_BOAT as H } from '../../../src/entities/bosses/bossConstants';
import { HarpoonBoat, type BoatArena } from '../../../src/entities/bosses/HarpoonBoat';

const ARENA: BoatArena = { x0: 1000, x1: 1424, floor: 900, surface: 916 };
/** Arenita parada en el muelle izquierdo. */
const LEFT = { x: ARENA.x0 + 50, y: ARENA.floor - 14 };

function run(b: HarpoonBoat, frames: number, target = LEFT): BossEvent[] {
  const out: BossEvent[] = [];
  for (let i = 0; i < frames; i++) out.push(...b.step({ target }));
  return out;
}

/** Lancha ya peleando. */
function fighting(): HarpoonBoat {
  const b = new HarpoonBoat(ARENA);
  b.begin();
  run(b, 200);
  b.fight();
  return b;
}

describe('La Aspiradora en lancha', () => {
  it('espera hasta que empieza, sale del agua y avisa que llegó', () => {
    const b = new HarpoonBoat(ARENA);
    expect(b.visible).toBe(false);
    expect(run(b, 30)).toEqual([]);
    b.begin();
    expect(b.phase).toBe('intro');
    expect(b.weakBox()).toBeNull();
    const ev = run(b, 200);
    expect(ev).toContainEqual({ type: 'arrived' });
    expect(b.phase).toBe('ready');
    expect(b.sink).toBe(0);
    // No choca hasta que termina el diálogo.
    expect(b.harmBoxes()).toEqual([]);
    b.fight();
    expect(b.engaged).toBe(true);
    expect(b.weakBox()).not.toBeNull();
  });

  it('va al lado lejano, avisa y dispara el arpón a la altura de quien está parada', () => {
    const b = fighting();
    let fire: BossEvent | undefined;
    for (let i = 0; i < 600 && !fire; i++) fire = b.step({ target: LEFT }).find((e) => e.type === 'fire');
    expect(fire).toBeDefined();
    // Se alejó de Arenita (muelle izquierdo) y le apuntó a ella.
    expect(b.x).toBe(b.maxX);
    expect(b.hdir).toBe(-1);
    if (fire?.type === 'fire') expect(fire.y).toBe(ARENA.floor - H.harpoonHeight);
    const ev = run(b, 200);
    // El arpón se clava en la pared izquierda.
    const stuck = ev.find((e) => e.type === 'stuck');
    if (stuck?.type === 'stuck') expect(stuck.x).toBe(ARENA.x0 + BOSS.wallMargin);
  });

  it('el aviso dura lo que dice la constante antes del disparo', () => {
    const b = fighting();
    let frames = 0;
    while (b.mode !== 'aim' && frames++ < 1000) b.step({ target: LEFT });
    let aimed = 0;
    while (b.harpoon === 'none') {
      expect(b.aiming).toBe(true);
      b.step({ target: LEFT });
      aimed++;
    }
    expect(aimed).toBe(H.aimFrames);
  });

  it('el arpón lastima en vuelo y vuelve a la lancha; después cruza al otro lado', () => {
    const b = fighting();
    let sawFlying = false;
    let crossed = false;
    for (let i = 0; i < 900 && !crossed; i++) {
      b.step({ target: LEFT });
      if (b.harpoon === 'fly') {
        sawFlying = true;
        expect(b.harmBoxes()).toHaveLength(2);
      }
      if (b.harpoon === 'back' || b.harpoon === 'stuck') expect(b.harmBoxes()).toHaveLength(1);
      if (sawFlying && b.harpoon === 'none' && b.x === b.minX) crossed = true;
    }
    expect(crossed).toBe(true);
  });

  it('cada golpe saca una vida y lo deja invulnerable un rato; a los 8 explota y se escapa', () => {
    const b = fighting();
    expect(b.hit(b.x - 20)).toBe(true);
    expect(b.hp).toBe(BOSS.hp - 1);
    expect(b.hit(b.x - 20)).toBe(false);
    run(b, BOSS.invulnerableFrames);
    expect(b.hit(b.x - 20)).toBe(true);
    for (let i = 2; i < BOSS.hp; i++) {
      run(b, BOSS.invulnerableFrames);
      b.hit(b.x - 20);
    }
    expect(b.hp).toBe(0);
    expect(b.phase).toBe('defeated');
    expect(b.engaged).toBe(false);
    expect(b.harmBoxes()).toEqual([]);
    const ev = run(b, BOSS.defeatFrames + BOSS.escapeFrames);
    expect(ev.filter((e) => e.type === 'blast').length).toBeGreaterThan(10);
    expect(ev).toContainEqual({ type: 'escaped' });
    expect(b.phase).toBe('gone');
    expect(b.pilotLift).toBeGreaterThan(100);
  });

  it('con menos vida va más rápido y tira dos arpones por tanda', () => {
    const fires = (hp: number) => {
      const b = fighting();
      b.hp = hp;
      let first = -1;
      let n = 0;
      for (let i = 0; i < 700; i++) {
        for (const e of b.step({ target: LEFT })) {
          if (e.type !== 'fire') continue;
          if (first < 0) first = i;
          n++;
        }
      }
      return { first, n };
    };
    const calm = fires(BOSS.hp);
    const angry = fires(2);
    expect(angry.first).toBeLessThan(calm.first);
    expect(angry.n).toBeGreaterThan(calm.n);
  });

  it('reset deja todo como al principio', () => {
    const b = fighting();
    run(b, 300);
    b.hit(0);
    b.reset();
    expect(b.phase).toBe('waiting');
    expect(b.hp).toBe(BOSS.hp);
    expect(b.harpoon).toBe('none');
    expect(b.x).toBe((ARENA.x0 + ARENA.x1) / 2);
  });
});
