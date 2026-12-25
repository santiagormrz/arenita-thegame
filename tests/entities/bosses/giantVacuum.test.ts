import { describe, expect, it } from 'vitest';
import { GiantVacuum, type GiantMode } from '../../../src/entities/bosses/GiantVacuum';
import { BOSS, FINAL } from '../../../src/entities/bosses/bossConstants';

const ARENA = { x0: 1000, x1: 1424, floor: 600 };
const ctx = { target: { x: 1100, y: 580 } };

function ready(): GiantVacuum {
  const b = new GiantVacuum(ARENA);
  b.begin();
  for (let i = 0; i < 1000 && b.phase === 'intro'; i++) b.step(ctx);
  expect(b.phase).toBe('ready');
  b.fight();
  return b;
}

/** Avanza hasta que se cumpla `until` (o falla). */
function run(b: GiantVacuum, until: () => boolean, max = 3000): void {
  for (let i = 0; i < max; i++) {
    if (until()) return;
    b.step(ctx);
  }
  throw new Error(`no llegó (modo ${b.mode}, vida ${b.hp})`);
}

/** Espera una ventana con la cúpula abierta y le pega. */
function hitOnce(b: GiantVacuum): void {
  run(b, () => b.weakBox() !== null && b.invulnerable === 0);
  expect(b.hit(b.pilotX)).toBe(true);
}

describe('La Aspiradora gigante', () => {
  it('fase 1: aspira desde la punta y después escupe pelusa con la cúpula abierta', () => {
    const b = ready();
    expect(b.stage).toBe(1);
    run(b, () => b.mode === 'suck');
    const s = b.suction();
    expect(s).not.toBeNull();
    expect(s?.dir).toBe(b.facing);
    expect(b.harmBoxes().some((h) => !h.hull && !h.safe)).toBe(true);
    run(b, () => b.mode === 'spit');
    expect(b.suction()).toBeNull();
    run(b, () => b.balls.length > 0);
    run(b, () => b.weakBox() !== null);
  });

  it('un golpe por ventana', () => {
    const b = ready();
    hitOnce(b);
    for (let i = 0; i < BOSS.invulnerableFrames + 5; i++) b.step(ctx);
    expect(b.weakBox()).toBeNull();
  });

  it('a los 2 golpes ruge y pasa a embestir; contra la pared queda mareada', () => {
    const b = ready();
    for (let i = 0; i < FINAL.hp - FINAL.stage2At; i++) hitOnce(b);
    expect(b.stage).toBe(2);
    expect(b.mode).toBe('roar');
    expect(b.weakBox()).toBeNull();
    const seen = new Set<GiantMode>();
    run(b, () => {
      seen.add(b.mode);
      return b.mode === 'stun';
    });
    expect(seen.has('rev')).toBe(true);
    expect(seen.has('charge')).toBe(true);
    expect(seen.has('suck')).toBe(false);
    const wallGap = Math.min(b.x - ARENA.x0, ARENA.x1 - b.x);
    expect(wallGap).toBeLessThan(FINAL.bodyHalfWidth + BOSS.wallMargin + 10);
    run(b, () => b.weakBox() !== null);
  });

  it('fase 3: El Jefe le traba una rueda y queda abierta; después aspira y embiste', () => {
    const b = ready();
    for (let i = 0; i < FINAL.hp - FINAL.stage3At; i++) hitOnce(b);
    expect(b.stage).toBe(3);
    run(b, () => b.mode === 'call');
    expect(b.helper.state).toBe('run');
    run(b, () => b.mode === 'jam');
    expect(b.helper.state).toBe('jam');
    expect(Math.abs(b.helper.x - b.wheelX)).toBeLessThan(1);
    hitOnce(b);
    run(b, () => b.mode === 'suck');
    expect(b.helper.state === 'leave' || b.helper.state === 'off').toBe(true);
    run(b, () => b.mode === 'charge');
  });

  it('con 6 golpes cae, explota y se va; la banda también', () => {
    const b = ready();
    for (let i = 0; i < FINAL.hp; i++) hitOnce(b);
    expect(b.phase).toBe('defeated');
    expect(b.engaged).toBe(false);
    let escaped = false;
    for (let i = 0; i < BOSS.defeatFrames + BOSS.escapeFrames + 10; i++) if (b.step(ctx).some((e) => e.type === 'escaped')) escaped = true;
    expect(escaped).toBe(true);
    expect(b.phase).toBe('gone');
  });

  it('no se sale de la arena', () => {
    const b = ready();
    for (let i = 0; i < 4000; i++) {
      b.step(ctx);
      if (b.weakBox() && b.invulnerable === 0 && i % 3 === 0) b.hit(b.pilotX);
      if (b.phase !== 'fight') break;
      expect(b.x - FINAL.bodyHalfWidth).toBeGreaterThanOrEqual(ARENA.x0);
      expect(b.x + FINAL.bodyHalfWidth).toBeLessThanOrEqual(ARENA.x1);
    }
  });
});
