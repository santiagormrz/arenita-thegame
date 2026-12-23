import { describe, expect, it } from 'vitest';
import { DustFx, type DustBody } from '../../../src/game/fx/DustFx';
import { DUST, SHAKE } from '../../../src/game/fx/fxConstants';
import { ScreenShake } from '../../../src/game/fx/ScreenShake';

describe('ScreenShake', () => {
  it('se sacude y se apaga solo', () => {
    const s = new ScreenShake();
    expect(s.offset).toEqual({ x: 0, y: 0 });
    s.kick(SHAKE.bossHit);
    let moved = false;
    for (let i = 0; i < SHAKE.bossHit.frames; i++) {
      s.step();
      const o = s.offset;
      if (o.x !== 0 || o.y !== 0) moved = true;
      expect(Math.abs(o.x)).toBeLessThanOrEqual(SHAKE.bossHit.power);
    }
    expect(moved).toBe(true);
    expect(s.active).toBe(false);
    expect(s.offset).toEqual({ x: 0, y: 0 });
  });

  it('una más débil no corta a una fuerte, y apagada no hace nada', () => {
    const s = new ScreenShake();
    s.kick(SHAKE.bossBlast);
    s.step();
    s.kick(SHAKE.hurt);
    for (let i = 0; i < SHAKE.hurt.frames + 2; i++) s.step();
    expect(s.active).toBe(true);
    const off = new ScreenShake();
    off.enabled = false;
    off.kick(SHAKE.death);
    off.step();
    expect(off.active).toBe(false);
  });
});

const body = (o: Partial<DustBody> = {}): DustBody => ({ x: 100, y: 100, ysp: 0, gsp: 0, grounded: true, skidding: false, spindashing: false, angle: 0, heightRadius: 19, facing: 1, ...o });

describe('DustFx', () => {
  it('aterrizar fuerte levanta polvo en los pies; caer despacio, no', () => {
    const d = new DustFx();
    d.observe(body({ grounded: false, ysp: 5 }));
    d.observe(body());
    expect(d.puffs.length).toBe(DUST.landPuffs);
    expect(d.puffs.every((p) => p.y < 119 + 1)).toBe(true);
    const soft = new DustFx();
    soft.observe(body({ grounded: false, ysp: 1 }));
    soft.observe(body());
    expect(soft.puffs.length).toBe(0);
  });

  it('derrapar y cargar el spin dash dejan nubes que se desvanecen', () => {
    const d = new DustFx();
    for (let i = 0; i < 12; i++) d.observe(body({ skidding: true, gsp: 4 }));
    expect(d.puffs.length).toBe(3);
    expect(d.puffs[0]?.vx).toBeLessThan(0);
    for (let i = 0; i < 12; i++) d.observe(body({ spindashing: true }));
    expect(d.puffs.length).toBeGreaterThan(3);
    for (let i = 0; i < DUST.life + 1; i++) d.observe(body());
    expect(d.puffs.length).toBe(0);
    expect(DustFx.look({ x: 0, y: 0, vx: 0, vy: 0, age: DUST.life }).alpha).toBe(0);
  });

  it('en una pared no hay polvo', () => {
    const d = new DustFx();
    for (let i = 0; i < 12; i++) d.observe(body({ skidding: true, angle: 90 }));
    expect(d.puffs.length).toBe(0);
  });
});
