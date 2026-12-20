import { beforeAll, describe, expect, it } from 'vitest';
import { ARENITA_ANIMATIONS } from '../../../src/art/sprites/arenita';
import { PlayerAnimator } from '../../../src/entities/player/animator';
import { buildSandboxLevel, sandboxSurface } from '../../../src/levels/sandbox';
import { PHYS } from '../../../src/physics/constants';
import { PlayerBody, type PhysicsInput } from '../../../src/physics/player/PlayerBody';
import { stepPlayer, type PhysicsWorld } from '../../../src/physics/player/playerPhysics';
import { input } from '../../physics/helpers';

let world: PhysicsWorld;
beforeAll(() => {
  const level = buildSandboxLevel();
  world = { map: level.map, switchers: level.switchers };
});

const standing = (x: number) => new PlayerBody(x, (sandboxSurface(x) ?? 0) - 1 - PHYS.standHeightRadius);

/** Corre física + animador y junta las animaciones vistas. */
function play(p: PlayerBody, frames: number, inp: (f: number) => PhysicsInput, a = new PlayerAnimator(ARENITA_ANIMATIONS)) {
  const seen = new Set<string>();
  const rotations = new Set<number>();
  for (let f = 0; f < frames; f++) {
    stepPlayer(p, inp(f), world);
    const v = a.step(p);
    seen.add(v.animation);
    rotations.add(v.rotation);
  }
  return { seen, rotations, a };
}

describe('animador conectado a la física (sandbox)', () => {
  it('arranca caminando, trota y derrapa al dar vuelta', () => {
    const p = standing(200);
    const { seen } = play(p, 140, (f) => input(f < 100 ? { right: true } : { left: true }));
    expect(seen).toContain('walk');
    expect(seen).toContain('run');
    expect(seen).toContain('skid');
  });

  it('spin dash y bola', () => {
    const p = standing(1600);
    const { seen } = play(p, 40, (f) => {
      if (f < 10) return input({ down: true, jumpPressed: f % 2 === 1, jumpHeld: f % 2 === 1 });
      return input();
    });
    expect(seen).toContain('crouch');
    expect(seen).toContain('spindash');
    expect(seen).toContain('ball');
  });

  it('en el loop corriendo rota siguiendo la curva', () => {
    const p = standing(1100);
    const { seen, rotations } = play(p, 400, () => input({ right: true }));
    expect(seen).toContain('sprint');
    const near = (deg: number) => [...rotations].some((r) => Math.abs(r - deg) < 6);
    expect(near(45) && near(90) && near(180) && near(270)).toBe(true);
  });

  it('salta como gata (sin bolita) y empuja contra la pared', () => {
    const p = standing(900);
    const { seen } = play(p, 260, (f) => input({ right: true, jumpPressed: f === 250, jumpHeld: f >= 250 }));
    expect(seen).toContain('push');
    expect(seen).toContain('jumpUp');
    expect(seen).not.toContain('ball');
  });
});
