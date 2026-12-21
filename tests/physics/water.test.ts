import { describe, expect, it } from 'vitest';
import { PlaySession, type GameEvent } from '../../src/game/PlaySession';
import { BubbleVent } from '../../src/objects/BubbleVent';
import { Camalote } from '../../src/objects/Camalote';
import { OBJ } from '../../src/objects/objectConstants';
import { PHYS } from '../../src/physics/constants';
import { NO_INPUT, PlayerBody } from '../../src/physics/player/PlayerBody';
import { inWater, updateWater, waterSurfaceAt, type WaterZone } from '../../src/physics/player/water';
import { FLOOR, testLevel } from '../objects/helpers';
import { flatWorld, input, run, standingAt } from './helpers';

const pool: WaterZone[] = [{ x0: 0, x1: 2000, top: 300, bottom: 512 }];

describe('agua', () => {
  it('zonas y superficie', () => {
    expect(inWater(pool, 100, 350)).toBe(true);
    expect(inWater(pool, 100, 250)).toBe(false);
    expect(waterSurfaceAt(pool, 100)).toBe(300);
    expect(waterSurfaceAt(pool, 3000)).toBeNull();
  });

  it('bajo el agua corre más lento y flota al saltar', () => {
    const world = flatWorld();
    const dry = standingAt(100);
    const wet = standingAt(100);
    wet.underwater = true;
    run(dry, world, 300, input({ right: true }));
    run(wet, world, 300, input({ right: true }));
    expect(dry.gsp).toBeCloseTo(PHYS.topSpeed);
    expect(wet.gsp).toBeCloseTo(PHYS.waterTopSpeed);
    // El salto llega a una altura parecida pero tarda mucho más (flota).
    const airTime = (p: PlayerBody) => {
      let frames = 0;
      run(p, world, 1, input({ jumpPressed: true, jumpHeld: true }));
      while (!p.grounded && frames < 1000) {
        run(p, world, 1, input({ jumpHeld: true }));
        frames++;
      }
      return frames;
    };
    const a = standingAt(100);
    const b = standingAt(100);
    b.underwater = true;
    expect(airTime(b)).toBeGreaterThan(airTime(a) * 1.5);
  });

  it('al entrar frena y al salir subiendo sale disparada', () => {
    const p = new PlayerBody(100, 310);
    p.grounded = false;
    p.xsp = 6;
    p.ysp = 4;
    expect(updateWater(p, pool)).toBe('enter');
    expect(p.underwater).toBe(true);
    expect(p.xsp).toBe(3);
    expect(p.ysp).toBe(1);
    p.y = 290;
    p.ysp = -3;
    expect(updateWater(p, pool)).toBe('exit');
    expect(p.ysp).toBe(-6);
    expect(updateWater(p, pool)).toBeNull();
  });

  it('en la partida, salpica y nunca se ahoga (tiene snorkel)', () => {
    const level = testLevel([]);
    level.water = [{ x0: 0, x1: 2048, top: FLOOR - 60, bottom: 512 }];
    const s = new PlaySession(level);
    const evs: GameEvent[] = [];
    for (let i = 0; i < 60 * 60; i++) evs.push(...s.step({ p1: NO_INPUT, p2: NO_INPUT, fly: false }));
    expect(s.body.underwater).toBe(true);
    expect(s.body.dead).toBe(false);
    expect(evs.some((e) => e.type === 'death')).toBe(false);
    // Saltando sale del agua: salpica.
    for (let i = 0; i < 120; i++) evs.push(...s.step({ p1: input({ jumpPressed: i === 0, jumpHeld: true }), p2: NO_INPUT, fly: false }));
    expect(evs.some((e) => e.type === 'splash')).toBe(true);
  });
});

describe('camalotes y burbujas', () => {
  it('el camalote se hunde un poco con Arenita encima y vuelve a flotar', () => {
    const c = new Camalote(100, 300, 48);
    const top0 = c.bounds.y0;
    const p = new PlayerBody(124, top0 - 1 - PHYS.standHeightRadius);
    p.grounded = true;
    for (let i = 0; i < 30; i++) c.step([p]);
    expect(c.depth).toBe(OBJ.camalote.sink);
    expect(p.y + PHYS.standHeightRadius + 1).toBeCloseTo(c.bounds.y0, 0);
    for (let i = 0; i < 30; i++) c.step([]);
    expect(c.depth).toBe(0);
  });

  it('el burbujero larga burbujas que suben y revientan en la superficie', () => {
    const v = new BubbleVent(100, 500, 300);
    let maxCount = 0;
    let sawBig = false;
    for (let i = 0; i < OBJ.bubbles.bigEvery + 10; i++) {
      v.step();
      maxCount = Math.max(maxCount, v.bubbles.length);
      sawBig ||= v.bubbles.some((b) => b.big);
    }
    expect(maxCount).toBeGreaterThan(1);
    expect(sawBig).toBe(true);
    for (let i = 0; i < 1000; i++) v.step();
    expect(v.bubbles.every((b) => b.y > 300)).toBe(true);
  });
});
