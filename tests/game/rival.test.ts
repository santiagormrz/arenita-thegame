import { describe, expect, it } from 'vitest';
import { RACE } from '../../src/game/gameConstants';
import { Rival, rivalFrame } from '../../src/game/rival';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { PHYS } from '../../src/physics/constants';
import type { PhysicsWorld } from '../../src/physics/player/playerPhysics';

const FLOOR = 400;
const START_Y = FLOOR - PHYS.standHeightRadius - 1;
// Piso con un pozo (1000–1080) y un escalón de 32 px (en 1600).
const world: PhysicsWorld = {
  map: new LevelBuilder(4096, 512).rect(0, FLOOR, 1000, 512).rect(1080, FLOOR, 1600, 512).rect(1600, FLOOR - 32, 4096, 512).build(),
  switchers: [],
};
const DEATH = 512 + 64;

function run(r: Rival, leaderX: (r: Rival) => number, frames: number): void {
  for (let i = 0; i < frames && r.state !== 'finished'; i++) r.step(world, leaderX(r), DEATH);
}

describe('El Jefe en la carrera', () => {
  it('espera hasta largar', () => {
    const r = new Rival(100, START_Y, 3000);
    run(r, () => 100, 60);
    expect(r.body.x).toBeCloseTo(100, 0);
    expect(rivalFrame(r, 0)).toBe('jefe_idle');
  });

  it('corre, salta el pozo y el escalón, y llega primero si Arenita no lo sigue de cerca', () => {
    const r = new Rival(100, START_Y, 3000);
    r.start();
    // Arenita siempre justo detrás: no afloja.
    run(r, (rv) => rv.body.x - 50, 2000);
    expect(r.won).toBe(true);
    expect(r.body.x).toBeGreaterThanOrEqual(3000);
  });

  it('afloja si le saca mucha ventaja a Arenita', () => {
    const r = new Rival(100, START_Y, 3000);
    r.start();
    run(r, () => 100, 600);
    expect(r.body.x).toBeLessThan(100 + RACE.leadMax + 100);
    expect(r.won).toBe(false);
  });

  it('si se cae a un pozo vuelve a un lugar firme', () => {
    const r = new Rival(950, START_Y, 3000);
    r.start();
    r.body.y = DEATH + 10;
    for (let i = 0; i < RACE.respawnDelay + 1; i++) r.step(world, 900, DEATH);
    expect(r.body.y).toBeLessThan(FLOOR);
  });

  it('si Arenita llega antes, para y no gana', () => {
    const r = new Rival(100, START_Y, 3000);
    r.start();
    run(r, (rv) => rv.body.x, 30);
    r.lose();
    expect(r.state).toBe('finished');
    expect(r.won).toBe(false);
    expect(rivalFrame(r, 0)).toBe('jefe_sit');
  });
});
