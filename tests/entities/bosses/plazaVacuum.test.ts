import { describe, expect, it } from 'vitest';
import { BOSS, PLAZA } from '../../../src/entities/bosses/bossConstants';
import { PlazaVacuum, type PlazaArena } from '../../../src/entities/bosses/PlazaVacuum';
import { BossFight } from '../../../src/game/bossFight';
import { PlayerBody } from '../../../src/physics/player/PlayerBody';

const A: PlazaArena = { x0: 1000, x1: 1424, floor: 600 };
const target = { x: A.x0 + 150, y: A.floor - 14 };

function fighting(): PlazaVacuum {
  const b = new PlazaVacuum(A);
  b.begin();
  for (let i = 0; i < 600 && b.phase === 'intro'; i++) b.step({ target });
  b.fight();
  return b;
}

function runUntil(b: PlazaVacuum, cond: () => boolean, max = 3000): number {
  for (let i = 0; i < max; i++) {
    if (cond()) return i;
    b.step({ target });
  }
  throw new Error('no pasó');
}

describe('súper aspiradora de la plaza (jefe de Vicoer)', () => {
  it('entra por la derecha con la banda esperando en la plaza', () => {
    const b = new PlazaVacuum(A);
    b.begin();
    runUntil(b, () => b.phase === 'ready', 600);
    expect(b.x).toBe(b.endX(1));
    expect(b.facing).toBe(-1);
    expect(b.x + PLAZA.bodyHalfWidth).toBeLessThanOrEqual(A.x1 - BOSS.wallMargin);
    expect(b.band).toHaveLength(4);
    for (const c of b.band) expect(c.state).toBe('wait');
  });

  it('al empezar aspira a toda la banda', () => {
    const b = fighting();
    expect(b.mode).toBe('gulp');
    runUntil(b, () => b.mode !== 'gulp', 200);
    for (const c of b.band) expect(c.state).toBe('inside');
  });

  it('abre la cúpula y escupe pelusa rodando hacia el centro: ahí se le pega', () => {
    const b = fighting();
    runUntil(b, () => b.mode === 'spit');
    expect(b.weakBox()).toBeNull();
    runUntil(b, () => b.weakBox() !== null, 100);
    expect(b.pilotY).toBeLessThan(b.roof);
    runUntil(b, () => b.balls.length > 0, 100);
    expect(b.balls[0]?.vx).toBeLessThan(0);
    // Las bolas se van por la otra punta.
    runUntil(b, () => b.balls.length === 0, 400);
  });

  it('va a la otra punta, da la vuelta, ruge y aspira hacia adelante', () => {
    const b = fighting();
    runUntil(b, () => b.mode === 'drive');
    expect(b.facing).toBe(-1);
    runUntil(b, () => b.mode === 'turn', 600);
    expect(b.x).toBe(b.endX(-1));
    runUntil(b, () => b.mode === 'warn');
    expect(b.facing).toBe(1);
    expect(b.revving).toBe(true);
    expect(b.suction()).toBeNull();
    runUntil(b, () => b.mode === 'suck');
    const s = b.suction();
    expect(s?.dir).toBe(1);
    expect(s?.x).toBeGreaterThan(b.x);
    // El cabezal lastima solo aspirando.
    expect(b.harmBoxes().find((h) => !h.hull && h.safe === false)).toBeDefined();
  });

  it('la succión arrastra a quien está adelante; corriendo se le escapa', () => {
    const f = new BossFight({ kind: 'plaza', x0: A.x0, x1: A.x1, floor: A.floor });
    const b = f.boss as PlazaVacuum;
    expect(b).toBeInstanceOf(PlazaVacuum);
    f.state = 'locked';
    b.begin();
    for (let i = 0; i < 600 && b.phase === 'intro'; i++) b.step({ target });
    b.fight();
    runUntil(b, () => b.mode === 'suck', 3000);
    // Aspira hacia la derecha (está en la punta izquierda).
    const p = new PlayerBody(b.nozzleX + 120, A.floor - 20);
    p.grounded = true;
    const x0 = p.x;
    f.pull(p);
    expect(p.x).toBeLessThan(x0);
    const pulled = x0 - p.x;
    expect(pulled).toBeLessThan(6);
    // Detrás de la máquina no la tira.
    const q = new PlayerBody(b.x - 80, A.floor - 20);
    const qx = q.x;
    f.pull(q);
    expect(q.x).toBe(qx);
  });

  it('un golpe por cúpula abierta; con 8 golpes revienta la bolsa y la banda se escapa', () => {
    const b = fighting();
    for (let k = 0; k < BOSS.hp; k++) {
      runUntil(b, () => b.weakBox() !== null && b.invulnerable === 0, 5000);
      expect(b.hit(b.pilotX)).toBe(true);
      expect(b.weakBox()).toBeNull();
    }
    expect(b.phase).toBe('defeated');
    for (const c of b.band) expect(c.state).toBe('free');
    const x = b.band[0]?.x ?? 0;
    runUntil(b, () => b.phase === 'gone', 1000);
    expect(b.band[0]?.x).toBeLessThan(x - 100);
  });

  it('con poca vida escupe más pelusa y aspira más fuerte', () => {
    const b = fighting();
    b.hp = 1;
    runUntil(b, () => b.mode === 'spit');
    let most = 0;
    runUntil(b, () => {
      most = Math.max(most, b.balls.length);
      return b.mode === 'drive';
    }, 400);
    expect(most).toBe(PLAZA.ballsMax);
    runUntil(b, () => b.mode === 'suck', 800);
    expect(b.suction()?.speed).toBe(PLAZA.pullSpeedMax);
  });
});
