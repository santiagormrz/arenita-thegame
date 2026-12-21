import { describe, expect, it } from 'vitest';
import { COMPANION } from '../../../src/entities/companion/companionConstants';
import { followInput, newFollowState } from '../../../src/entities/companion/followAI';
import { InputHistory } from '../../../src/entities/companion/InputHistory';
import { flatWorld, input, standingAt } from '../../physics/helpers';
import { NO_INPUT } from '../../../src/physics/player/PlayerBody';
import { Duo, viewAround } from './helpers';

describe('InputHistory', () => {
  it('devuelve lo grabado con el retraso pedido', () => {
    const h = new InputHistory(17, 0, 0);
    for (let i = 0; i < 30; i++) h.push(input({ right: i % 2 === 0 }), i, 0);
    expect(h.get(0).x).toBe(29);
    expect(h.get(16).x).toBe(13);
    expect(h.get(16).input.right).toBe(false);
    expect(h.get(15).input.right).toBe(true);
  });
  it('fill deja todo quieto en un lugar', () => {
    const h = new InputHistory(4, 0, 0);
    h.push(input({ jumpPressed: true }), 5, 5);
    h.fill(9, 9);
    expect(h.get(0)).toEqual({ input: input(), x: 9, y: 9 });
  });
});

describe('followInput', () => {
  it('repite la entrada retrasada si está cerca', () => {
    const a = standingAt(100);
    const out = followInput(a, { input: input({ down: true }), x: 105, y: a.y }, newFollowState());
    expect(out.down).toBe(true);
    expect(out.right).toBe(false);
  });
  it('si quedó lejos camina hacia la posición retrasada', () => {
    const a = standingAt(100);
    expect(followInput(a, { input: input({ left: true }), x: 200, y: a.y }, newFollowState()).right).toBe(true);
  });
  it('salta si Arenita está bastante más arriba, con espera entre saltos', () => {
    const a = standingAt(100);
    const st = newFollowState();
    const high = { input: input(), x: 110, y: a.y - 60 };
    expect(followInput(a, high, st).jumpPressed).toBe(true);
    expect(followInput(a, high, st).jumpPressed).toBe(false);
  });
});

describe('Alaska sigue a Arenita', () => {
  it('corriendo, se mantiene cerca y detrás', () => {
    const d = new Duo(flatWorld(), 200);
    let maxGap = 0;
    d.run(240, () => input({ right: true }));
    for (let f = 0; f < 120; f++) {
      d.step(input({ right: true }));
      maxGap = Math.max(maxGap, Math.abs(d.gap));
    }
    expect(d.alaska.mode).toBe('follow');
    expect(maxGap).toBeLessThan(80);
    expect(d.gap).toBeGreaterThan(0);
  });

  it('cuando Arenita frena, Alaska se acerca y queda quieta al lado', () => {
    const d = new Duo(flatWorld(), 200);
    d.run(120, () => input({ right: true }));
    d.run(200);
    expect(Math.abs(d.gap)).toBeLessThanOrEqual(COMPANION.followDeadZone + 8);
    expect(d.alaska.body.gsp).toBe(0);
  });

  it('si quedó lejos acelera para alcanzarla', () => {
    const d = new Duo(flatWorld(), 900, 500);
    d.run(30, () => input({ right: true }));
    let fastest = 0;
    for (let f = 0; f < 60; f++) {
      d.step(input({ right: true }));
      fastest = Math.max(fastest, Math.abs(d.alaska.body.gsp));
    }
    expect(fastest).toBeGreaterThan(6);
  });

  it('salta una pared que Arenita pasó saltando', () => {
    const world = flatWorld((b) => b.rect(500, 360, 520, 400));
    const d = new Duo(world, 420);
    d.run(220, (f) => input({ right: true, jumpPressed: f === 40, jumpHeld: f >= 40 && f < 70 }));
    expect(d.leader.x).toBeGreaterThan(520);
    d.run(120, () => input({ right: true }));
    expect(d.alaska.body.x).toBeGreaterThan(520);
    expect(d.alaska.mode).toBe('follow');
  });
});

describe('Alaska nunca muere: reaparece con la bolsa', () => {
  it('si cae a un pozo vuelve colgada desde arriba y aterriza cerca de Arenita', () => {
    const world = flatWorld((b) => b.clear(300, 400, 360, 512));
    const d = new Duo(world, 380, 320);
    d.alaska.body.y = 2000; // cayó
    const ev = d.step();
    expect(ev.respawned).toBe(true);
    expect(d.alaska.mode).toBe('respawn');
    expect(d.alaska.body.y).toBeLessThan(d.leader.y);
    d.run(300);
    expect(d.alaska.mode).toBe('follow');
    expect(d.alaska.body.grounded).toBe(true);
    expect(Math.abs(d.gap)).toBeLessThan(60);
  });

  it('con Arenita en el aire sigue colgada de la bolsa; se suelta cuando ella toca el piso', () => {
    const d = new Duo(flatWorld(), 380, 320);
    d.alaska.body.y = 2000;
    d.step();
    expect(d.alaska.mode).toBe('respawn');
    // Arenita "volando" (sin pasar por la física): en el aire todo el rato.
    d.leader.grounded = false;
    const ctx = { view: viewAround(d.leader), deathY: 1000, bossActive: false, chaseActive: false };
    for (let f = 0; f < 300; f++) d.alaska.step(d.leader, NO_INPUT, NO_INPUT, ctx, d.world);
    expect(d.alaska.mode).toBe('respawn');
    d.run(120);
    expect(d.alaska.mode).toBe('follow');
  });

  it('si queda fuera de cámara mucho tiempo, reaparece', () => {
    const d = new Duo(flatWorld(), 1500, 200);
    let respawned = false;
    for (let f = 0; f < COMPANION.offscreenFrames + 5; f++) respawned ||= d.step().respawned;
    expect(respawned).toBe(true);
  });

  it('si está trabada lejos de Arenita, reaparece', () => {
    const world = flatWorld((b) => b.rect(400, 200, 416, 400));
    const d = new Duo(world, 470, 380);
    let respawned = false;
    // Arenita del otro lado de una pared alta: Alaska empuja y salta, pero no pasa.
    for (let f = 0; f < COMPANION.stuckFrames + 120 && !respawned; f++) respawned = d.step().respawned;
    expect(respawned).toBe(true);
  });
});

describe('modo 2 jugadores', () => {
  it('el jugador 2 toma el control y, sin entradas, vuelve la IA', () => {
    const d = new Duo(flatWorld(), 400);
    d.step(input(), input({ left: true }));
    expect(d.alaska.mode).toBe('player');
    const x0 = d.alaska.body.x;
    d.run(30, () => input(), () => input({ left: true }));
    expect(d.alaska.body.x).toBeLessThan(x0 - 5);
    d.run(COMPANION.player2IdleFrames);
    expect(d.alaska.mode).toBe('follow');
  });
});

describe('ladrido', () => {
  it('ladra si Arenita se queda quieta, con cooldown largo', () => {
    const d = new Duo(flatWorld(), 400);
    d.run(COMPANION.barkLeaderIdle + 2);
    const barks = () => d.log.filter((e) => e.barked).length;
    expect(barks()).toBe(1);
    d.run(COMPANION.barkCooldown - 10);
    expect(barks()).toBe(1);
  });
  it('ladra si hay un enemigo débil cerca', () => {
    const d = new Duo(flatWorld(), 400);
    d.ctx.weakEnemyNear = true;
    expect(d.step().barked).toBe(true);
  });
});

describe('ataque', () => {
  it('su salto ataca', () => {
    const d = new Duo(flatWorld(), 400);
    d.alaska.body.jumping = true;
    expect(d.alaska.canAttack).toBe(true);
  });
});

describe('animaciones propias de Alaska', () => {
  it('bolsa al reaparecer, sorpresa con la pelota y ladrido quieta', async () => {
    const { companionOverride } = await import('../../../src/entities/companion/companionAnim');
    const { ALASKA_ANIMATIONS } = await import('../../../src/art/sprites/alaska');
    const { PlayerAnimator } = await import('../../../src/entities/player/animator');
    const d = new Duo(flatWorld(), 400);
    expect(companionOverride(d.alaska)).toBeNull();
    d.alaska.barkTimer = 10;
    expect(companionOverride(d.alaska)).toBe('bark');
    d.alaska.mode = 'respawn';
    expect(companionOverride(d.alaska)).toBe('parachute');
    for (const name of ['bark', 'parachute', 'surprise']) expect(ALASKA_ANIMATIONS[name], name).toBeDefined();
    // El mismo animador sirve para Alaska: todas las animaciones que elige la física existen.
    const a = new PlayerAnimator(ALASKA_ANIMATIONS);
    for (const over of [{}, { gsp: 2 }, { gsp: 7 }, { gsp: 12 }, { rolling: true }, { grounded: false, jumping: true, ysp: -5 }]) {
      Object.assign(d.alaska.body, { gsp: 0, rolling: false, jumping: false, grounded: true, ysp: 0 }, over);
      expect(() => a.step(d.alaska.body)).not.toThrow();
    }
  });
});

describe('bolsa con Arenita corriendo', () => {
  it('la bolsa acompaña a Arenita aunque corra rápido', () => {
    const d = new Duo(flatWorld(), 300, 280);
    d.alaska.body.y = 2000;
    d.step();
    expect(d.alaska.mode).toBe('respawn');
    // Arenita se mueve 8 px por paso (sin física, como volando) y queda en el aire.
    const ctx = { view: viewAround(d.leader), deathY: 1000, bossActive: false, chaseActive: false };
    for (let f = 0; f < 120; f++) {
      d.leader.x += 8;
      d.leader.grounded = false;
      ctx.view = viewAround(d.leader);
      d.alaska.step(d.leader, NO_INPUT, NO_INPUT, ctx, d.world);
    }
    expect(Math.abs(d.leader.x - d.alaska.body.x)).toBeLessThan(COMPANION.respawnOffsetX + 4);
  });
});

describe('bolsa con Arenita saltando', () => {
  it('baja y se suelta aunque Arenita salte todo el tiempo', () => {
    const d = new Duo(flatWorld(), 300, 280);
    d.alaska.body.y = 2000;
    d.step();
    expect(d.alaska.mode).toBe('respawn');
    // Saltos seguidos: apenas toca el piso, salta de nuevo.
    d.run(600, (f) => input({ jumpPressed: f % 2 === 0, jumpHeld: true }));
    expect(d.alaska.mode).toBe('follow');
  });
});
