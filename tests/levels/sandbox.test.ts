import { beforeAll, describe, expect, it } from 'vitest';
import { buildSandboxLevel, SANDBOX, sandboxSurface } from '../../src/levels/sandbox';
import type { Level } from '../../src/levels/Level';
import { Layer } from '../../src/physics/collision/types';
import { modeFromAngle, Mode } from '../../src/physics/angles';
import { PHYS } from '../../src/physics/constants';
import { PlayerBody } from '../../src/physics/player/PlayerBody';
import { stepPlayer, type PhysicsWorld } from '../../src/physics/player/playerPhysics';
import { input } from '../physics/helpers';

let level: Level;
let world: PhysicsWorld;

beforeAll(() => {
  level = buildSandboxLevel();
  world = { map: level.map, switchers: level.switchers };
});

const standing = (x: number) => new PlayerBody(x, (sandboxSurface(x) ?? 0) - 1 - PHYS.standHeightRadius);

describe('nivel sandbox', () => {
  it('la jugadora arranca apoyada en el inicio', () => {
    const p = new PlayerBody(level.start.x, level.start.y);
    stepPlayer(p, input(), world);
    expect(p.grounded).toBe(true);
    expect(p.y).toBe(level.start.y);
  });

  it('el bloque de pared frena, y saltando se pasa', () => {
    const p = standing(900);
    for (let f = 0; f < 200; f++) stepPlayer(p, input({ right: true }), world);
    expect(p.x).toBeLessThan(SANDBOX.wallBlock.x0);
    for (let f = 0; f < 120; f++) stepPlayer(p, input({ right: true, jumpPressed: f === 0, jumpHeld: true }), world);
    expect(p.x).toBeGreaterThan(SANDBOX.wallBlock.x1);
    expect(p.grounded).toBe(true);
  });

  it('en la pendiente de 22.5° quieta no resbala; en la de 45° sí', () => {
    const soft = standing(1250);
    for (let f = 0; f < 60; f++) stepPlayer(soft, input(), world);
    expect(soft.gsp).toBe(0);
    expect(soft.angle).toBeGreaterThan(15);

    const steep = standing(1450);
    for (let f = 0; f < 20; f++) stepPlayer(steep, input(), world);
    expect(steep.gsp).toBeGreaterThan(0.5);
    expect(steep.x).toBeGreaterThan(1450);
  });

  it('con velocidad de la bajada completa el loop: pared, techo y vuelta a la capa A', () => {
    const p = standing(1100);
    const modes = new Set<Mode>();
    let usedB = false;
    let f = 0;
    for (; f < 600 && p.x < 2200; f++) {
      stepPlayer(p, input({ right: true }), world);
      if (p.grounded) modes.add(modeFromAngle(p.angle));
      if (p.layer === Layer.B) usedB = true;
      expect(p.y).toBeLessThan(SANDBOX.height);
    }
    expect(p.x).toBeGreaterThanOrEqual(2200);
    expect(p.grounded).toBe(true);
    expect([...modes].sort()).toEqual([Mode.Floor, Mode.RightWall, Mode.Ceiling, Mode.LeftWall]);
    expect(usedB).toBe(true);
    expect(p.layer).toBe(Layer.A);
  });

  it('sin velocidad no completa el loop: se cae de la pared y no se traba', () => {
    const { cx } = SANDBOX.loop;
    const p = standing(cx - 300);
    let detached = false;
    let maxX = p.x;
    for (let f = 0; f < 900; f++) {
      const ev = stepPlayer(p, input({ right: f < 200 }), world);
      detached ||= ev.detached;
      maxX = Math.max(maxX, p.x);
    }
    expect(maxX).toBeLessThan(cx + SANDBOX.loop.rIn + 10);
    expect(detached).toBe(true);
    expect(p.grounded).toBe(true);
    expect(p.angle).toBe(0);
    expect(p.y).toBe(SANDBOX.groundLow - 1 - PHYS.standHeightRadius);
  });

  it('spin dash desde quieta antes del loop lo completa', () => {
    const p = standing(1600);
    stepPlayer(p, input({ down: true }), world);
    for (let i = 0; i < 4; i++) {
      stepPlayer(p, input({ down: true, jumpPressed: true, jumpHeld: true }), world);
      stepPlayer(p, input({ down: true }), world);
    }
    let f = 0;
    for (; f < 300 && p.x < 2200; f++) stepPlayer(p, input(), world);
    expect(p.x).toBeGreaterThanOrEqual(2200);
  });

  it('el pozo mata: cae por debajo del nivel', () => {
    const p = standing(2500);
    let fell = false;
    for (let f = 0; f < 300 && !fell; f++) {
      stepPlayer(p, input({ right: true }), world);
      fell = p.y > level.deathY;
    }
    expect(fell).toBe(true);
  });

  it('medio tubo: rodando sube por la pared (modo pared) y vuelve', () => {
    const p = standing(3200);
    p.gsp = 9;
    p.facing = 1;
    stepPlayer(p, input({ down: true }), world); // rueda
    expect(p.rolling).toBe(true);
    const modes = new Set<Mode>();
    let minY = p.y;
    for (let f = 0; f < 240; f++) {
      stepPlayer(p, input(), world);
      if (p.grounded) modes.add(modeFromAngle(p.angle));
      minY = Math.min(minY, p.y);
      expect(p.x).toBeGreaterThan(SANDBOX.halfPipe.x0 - 20);
      expect(p.x).toBeLessThan(SANDBOX.halfPipe.x1 + 20);
    }
    expect(modes.has(Mode.RightWall)).toBe(true);
    expect(minY).toBeLessThan(SANDBOX.halfPipe.bottom - 100);
  });

  it('cada pared lenta del medio tubo la hace resbalar y volver al fondo', () => {
    const p = standing(3200);
    for (let f = 0; f < 150; f++) stepPlayer(p, input({ right: true }), world);
    for (let f = 0; f < 600; f++) stepPlayer(p, input(), world);
    expect(p.grounded).toBe(true);
    expect(p.y).toBe(SANDBOX.halfPipe.bottom - 1 - PHYS.standHeightRadius);
  });
});

describe('objetos del sandbox', () => {
  it('los objetos de piso están apoyados y las croquetas no están dentro de lo sólido', () => {
    for (const o of level.objects) {
      if (o.type === 'croqueta') {
        expect(level.map.isSolid(o.x, o.y, Layer.A, 'down'), `croqueta en ${o.x},${o.y}`).toBe(false);
        continue;
      }
      if (o.type === 'platform' || o.type === 'ramp' || o.type === 'spikes') continue;
      if (o.type === 'spring' && o.dir !== 'up') continue;
      expect(sandboxSurface(o.x), `${o.type} en ${o.x}`).toBe(o.y);
    }
  });

  it('hay un tazón de cada lado del pozo y monitores de los cinco tipos', () => {
    const bowls = level.objects.filter((o) => o.type === 'bowl');
    expect(bowls.some((b) => b.x < SANDBOX.pit.x0)).toBe(true);
    expect(bowls.some((b) => b.x > SANDBOX.pit.x1)).toBe(true);
    const kinds = new Set(level.objects.flatMap((o) => (o.type === 'monitor' ? [o.kind] : [])));
    expect(kinds.size).toBe(5);
  });
});

describe('enemigos del sandbox', () => {
  it('las aspiradoras arrancan apoyadas en el piso', async () => {
    const { senseDistance } = await import('../../src/physics/collision/sensor');
    const { ENEMY } = await import('../../src/entities/enemies/enemyConstants');
    const vacuums = level.enemies.filter((e) => e.kind === 'vacuum');
    expect(vacuums.length).toBeGreaterThan(0);
    for (const v of vacuums) expect(senseDistance(level.map, v.x, v.y + ENEMY.vacuum.halfHeight, 'down', Layer.A), `x ${v.x}`).toBe(0);
  });

  it('el pescado del pozo salta cuando Arenita llega al borde', async () => {
    const { PlaySession } = await import('../../src/game/PlaySession');
    const { NO_INPUT } = await import('../../src/physics/player/PlayerBody');
    const s = new PlaySession(level);
    s.body.x = SANDBOX.pit.x0 - 40;
    s.body.y = SANDBOX.groundLow - 20;
    s.cam.update(s.body);
    const fish = s.enemies.enemies.find((e) => e.kind === 'fish');
    if (!fish) throw new Error('sin pescado');
    let top = fish.y;
    for (let i = 0; i < 240; i++) {
      s.step({ p1: NO_INPUT, p2: NO_INPUT, fly: false });
      top = Math.min(top, fish.y);
    }
    expect(top).toBeLessThan(SANDBOX.groundLow - 100);
  });
});
