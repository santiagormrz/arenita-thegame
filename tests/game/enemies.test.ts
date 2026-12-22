import { describe, expect, it } from 'vitest';
import { ENEMY } from '../../src/entities/enemies/enemyConstants';
import type { EnemySpec } from '../../src/entities/enemies/types';
import { PlaySession, type GameEvent, type SessionInput } from '../../src/game/PlaySession';
import { NO_INPUT, type PhysicsInput } from '../../src/physics/player/PlayerBody';
import { input } from '../physics/helpers';
import { FLOOR, testLevel } from '../objects/helpers';

const idle: SessionInput = { p1: NO_INPUT, p2: NO_INPUT, fly: false };
const p1 = (i: PhysicsInput): SessionInput => ({ p1: i, p2: NO_INPUT, fly: false });
const vacuum = (x: number): EnemySpec => ({ kind: 'vacuum', x, y: FLOOR - 7 });
const session = (enemies: EnemySpec[]) => new PlaySession(testLevel([], undefined, enemies));

function run(s: PlaySession, frames: number, inp: SessionInput | ((f: number) => SessionInput) = idle): GameEvent[] {
  const out: GameEvent[] = [];
  for (let f = 0; f < frames; f++) out.push(...s.step(typeof inp === 'function' ? inp(f) : inp));
  return out;
}
const enemyEvents = (evs: GameEvent[]) => evs.filter((e): e is Extract<GameEvent, { type: 'enemy' }> => e.type === 'enemy');

describe('enemigos en la partida', () => {
  it('caminando contra un enemigo, Arenita se lastima', () => {
    const s = session([vacuum(180)]);
    s.stats.croquetas = 5;
    const evs = run(s, 60, p1(input({ right: true })));
    expect(evs.some((e) => e.type === 'hurt')).toBe(true);
    expect(s.enemies.enemies[0]?.alive).toBe(true);
  });

  it('rodando lo elimina y suma 100 puntos', () => {
    const s = session([vacuum(400)]);
    run(s, 40, p1(input({ right: true })));
    s.body.gsp = 6;
    const evs = run(s, 60, (f) => p1(input({ down: f < 2 })));
    const hits = enemyEvents(evs);
    expect(hits).toHaveLength(1);
    expect(hits[0]?.points).toBe(100);
    expect(hits[0]?.by).toBe('arenita');
    expect(s.stats.score).toBe(100);
    expect(s.enemies.critters.active()).toHaveLength(1);
  });

  it('combo: rebotando de enemigo en enemigo sin tocar el piso, 100, 200, 500…', () => {
    // Tres mosquitos apilados en vertical debajo de Arenita, que cae saltando.
    const s = session([
      { kind: 'mosquito', x: 300, y: 300 },
      { kind: 'mosquito', x: 300, y: 330 },
      { kind: 'mosquito', x: 300, y: 360 },
    ]);
    for (const e of s.enemies.enemies) e.stun = 999;
    s.body.x = 300;
    s.body.y = 200;
    s.body.grounded = false;
    s.body.jumping = true;
    s.body.ysp = 6;
    // Que el rebote no la saque: la volvemos a empujar para abajo después de cada golpe.
    const pts: number[] = [];
    for (let f = 0; f < 120; f++) {
      for (const e of enemyEvents(s.step(idle))) {
        pts.push(e.points);
        s.body.ysp = 6;
      }
    }
    expect(pts).toEqual([100, 200, 500]);
    // Al tocar el piso el combo vuelve a cero.
    expect(s.body.grounded).toBe(true);
    expect(s.chain).toBe(0);
  });

  it('aturdido (ladrido) no lastima', () => {
    const s = session([vacuum(180)]);
    for (const e of s.enemies.enemies) e.stun = 999;
    const evs = run(s, 60, p1(input({ right: true })));
    expect(evs.some((e) => e.type === 'hurt' || e.type === 'death')).toBe(false);
  });

  it('Alaska saltando elimina enemigos; caminando, rebota y nunca muere', () => {
    const s = session([vacuum(60)]);
    // Alaska arranca 26 px detrás de Arenita (x 74): la aspiradora la alcanza.
    const evs = run(s, 200);
    expect(evs.some((e) => e.type === 'death')).toBe(false);
    expect(s.companion.body.dead).toBe(false);
    const s2 = session([vacuum(60)]);
    s2.companion.body.jumping = true;
    s2.companion.body.grounded = false;
    s2.companion.body.ysp = 2;
    s2.companion.body.y = FLOOR - 24;
    s2.companion.body.x = 60;
    const evs2 = run(s2, 2);
    expect(enemyEvents(evs2)[0]?.by).toBe('alaska');
    expect(s2.stats.score).toBe(ENEMY.helperPoints);
  });

  it('Alaska ladra cuando hay un enemigo despierto cerca y lo aturde', () => {
    const s = session([{ kind: 'mosquito', x: 40, y: FLOOR - 60 }]);
    const evs = run(s, 120);
    const bark = evs.find((e): e is Extract<GameEvent, { type: 'bark' }> => e.type === 'bark');
    expect(bark?.stunned).toBe(1);
    expect(s.enemies.enemies[0]?.stun).toBeGreaterThan(0);
  });

  it('al perder una vida los enemigos vuelven', () => {
    const s = session([vacuum(400)]);
    const e = s.enemies.enemies[0];
    if (e) s.enemies.defeat(e, 100);
    s.stats.croquetas = 0;
    s.body.y = 10_000;
    run(s, 400);
    expect(s.enemies.enemies[0]?.alive).toBe(true);
  });
});

describe('chicharra en la partida', () => {
  it('el chirrido marea a Arenita: queda sin control un rato, sin lastimarse', () => {
    const s = session([]);
    const at = { x: s.body.x + 40, y: s.body.y - 10 };
    const s2 = session([{ kind: 'cicada', x: at.x, y: at.y }]);
    s2.stats.croquetas = 5;
    const evs = run(s2, ENEMY.cicada.telegraph + 20);
    expect(evs.some((e) => e.type === 'dazed')).toBe(true);
    expect(evs.some((e) => e.type === 'hurt')).toBe(false);
    expect(s2.dazed).toBeGreaterThan(0);
    // Mareada, apretar a la derecha no la mueve.
    const x = s2.body.x;
    run(s2, 10, p1(input({ right: true })));
    expect(Math.abs(s2.body.x - x)).toBeLessThan(1);
    run(s2, ENEMY.cicada.dazeFrames + 5, p1(input({ left: true })));
    expect(s2.body.x).toBeLessThan(x - 2);
  });
});
