import { describe, expect, it } from 'vitest';
import { OBJ } from '../../src/objects/objectConstants';
import { Zipline } from '../../src/objects/Zipline';
import { PHYS } from '../../src/physics/constants';
import { PlayerBody, NO_INPUT } from '../../src/physics/player/PlayerBody';
import { stepPlayer } from '../../src/physics/player/playerPhysics';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { input } from '../physics/helpers';

function airborneAt(z: Zipline): PlayerBody {
  const p = new PlayerBody(z.handleX, z.handleY + OBJ.zipline.grabDrop + 4);
  p.grounded = false;
  p.jumping = true;
  p.xsp = 3;
  p.ysp = -1;
  return p;
}

const world = () => {
  const b = new LevelBuilder(800, 400);
  b.rect(0, 380, 800, 400);
  return { map: b.build(), switchers: [] };
};

describe('cable para deslizarse', () => {
  it('saltando contra el manillar se cuelga y baja cada vez más rápido', () => {
    const z = new Zipline(100, 100, 500, 260);
    const p = airborneAt(z);
    expect(z.interact(p)).toBe(true);
    expect(p.hanging).toBe(true);
    expect(z.state).toBe('riding');
    const w = world();
    let last = z.speed;
    for (let i = 0; i < 30; i++) {
      z.step();
      stepPlayer(p, NO_INPUT, w);
      expect(z.speed).toBeGreaterThanOrEqual(last);
      last = z.speed;
    }
    // Va colgada abajo del manillar, agarrada de la barra.
    expect(p.x).toBeCloseTo(z.handleX);
    expect(p.y).toBeGreaterThan(z.handleY);
    expect(p.hangGrip).toEqual({ x: z.handleX, y: z.handleY + OBJ.zipline.gripDrop });
  });

  it('al final la suelta con la velocidad del cable y el manillar vuelve solo', () => {
    const z = new Zipline(100, 100, 400, 220);
    const p = airborneAt(z);
    z.interact(p);
    for (let i = 0; i < 400 && z.state === 'riding'; i++) z.step();
    expect(p.hanging).toBe(false);
    expect(p.xsp).toBeGreaterThan(OBJ.zipline.startSpeed);
    expect(z.state).toBe('return');
    for (let i = 0; i < 400 && z.state !== 'idle'; i++) z.step();
    expect(z.pos).toBe(0);
    // Ya libre: no se agarra si está en el piso.
    const q = new PlayerBody(z.handleX, z.handleY + 14);
    expect(z.interact(q)).toBe(false);
  });

  it('saltando se suelta antes, hacia arriba', () => {
    const z = new Zipline(100, 100, 500, 260);
    const p = airborneAt(z);
    z.interact(p);
    const w = world();
    for (let i = 0; i < 10; i++) {
      z.step();
      stepPlayer(p, NO_INPUT, w);
    }
    const ev = stepPlayer(p, input({ jumpPressed: true, jumpHeld: true }), w);
    expect(ev.jumped).toBe(true);
    expect(p.hanging).toBe(false);
    expect(p.ysp).toBeLessThan(-PHYS.jumpForce * PHYS.hangJumpFactor + 1);
    z.step();
    expect(z.state).toBe('return');
  });
});
