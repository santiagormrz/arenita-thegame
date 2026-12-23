import { describe, expect, it } from 'vitest';
import { PHYS } from '../../src/physics/constants';
import { NO_INPUT } from '../../src/physics/player/PlayerBody';
import { hurtPlayer, killPlayer, launchPlayer, pushPlayer, stepPlayer } from '../../src/physics/player/playerPhysics';
import { flatWorld, input, restY, run, standingAt } from './helpers';

const REST = restY();
/** Cuánto baja el centro al hacerse bolita. */
const BALL_DROP = PHYS.standHeightRadius - PHYS.rollHeightRadius;

describe('física del jugador: suelo plano', () => {
  it('quieta se mantiene estable', () => {
    const w = flatWorld();
    const p = standingAt(300);
    run(p, w, 120, input());
    expect(p.grounded).toBe(true);
    expect(p.y).toBe(REST);
    expect(p.x).toBe(300);
    expect(p.angle).toBe(0);
  });

  it('acelera hasta la velocidad máxima y no la supera', () => {
    const w = flatWorld();
    const p = standingAt(100);
    run(p, w, 200, input({ right: true }));
    expect(p.gsp).toBe(PHYS.topSpeed);
    expect(Math.ceil(PHYS.topSpeed / PHYS.acceleration)).toBe(128); // ~2 s hasta velocidad máxima
  });

  it('frenar presionando al revés y dar vuelta a 0.5', () => {
    const w = flatWorld();
    const p = standingAt(100);
    run(p, w, 200, input({ right: true }));
    run(p, w, 12, input({ left: true }));
    expect(p.gsp).toBe(-PHYS.turnaroundSpeed);
    expect(p.facing).toBe(-1);
  });

  it('marca derrape al frenar rápido', () => {
    const w = flatWorld();
    const p = standingAt(100);
    run(p, w, 200, input({ right: true }));
    stepPlayer(p, input({ left: true }), w);
    expect(p.skidding).toBe(true);
  });

  it('la fricción la detiene', () => {
    const w = flatWorld();
    const p = standingAt(100);
    run(p, w, 200, input({ right: true }));
    run(p, w, 200, input());
    expect(p.gsp).toBe(0);
  });

  it('salto completo ≈ 6.5²/(2·0.21875) px y salto corto más bajo', () => {
    const w = flatWorld();
    const full = standingAt(300);
    let top = full.y;
    for (let f = 0; f < 100; f++) {
      stepPlayer(full, input({ jumpPressed: f === 0, jumpHeld: true }), w);
      top = Math.min(top, full.y);
    }
    const height = REST + BALL_DROP - top;
    expect(height).toBeGreaterThan(90);
    expect(height).toBeLessThan(100);
    expect(full.grounded).toBe(true);
    expect(full.rolling).toBe(false);
    expect(full.y).toBe(REST);

    const short = standingAt(300);
    let topShort = short.y;
    for (let f = 0; f < 100; f++) {
      stepPlayer(short, input({ jumpPressed: f === 0, jumpHeld: f < 3 }), w);
      topShort = Math.min(topShort, short.y);
    }
    expect(REST + BALL_DROP - topShort).toBeLessThan(height * 0.6);
  });

  it('rueda con abajo en movimiento y se detiene', () => {
    const w = flatWorld();
    const p = standingAt(100);
    run(p, w, 100, input({ right: true }));
    stepPlayer(p, input({ down: true }), w);
    expect(p.rolling).toBe(true);
    expect(p.heightRadius).toBe(PHYS.rollHeightRadius);
    expect(p.y).toBe(REST + BALL_DROP);
    run(p, w, 400, input());
    expect(p.rolling).toBe(false);
    expect(p.y).toBe(REST);
  });

  it('se agacha quieta y mira arriba', () => {
    const w = flatWorld();
    const p = standingAt(100);
    stepPlayer(p, input({ down: true }), w);
    expect(p.crouching).toBe(true);
    stepPlayer(p, input({ up: true }), w);
    expect(p.lookingUp).toBe(true);
    expect(p.crouching).toBe(false);
  });

  it('spin dash: cargar y soltar', () => {
    const w = flatWorld();
    const p = standingAt(100);
    stepPlayer(p, input({ down: true }), w);
    stepPlayer(p, input({ down: true, jumpPressed: true, jumpHeld: true }), w);
    expect(p.spindashing).toBe(true);
    for (let i = 0; i < 3; i++) {
      stepPlayer(p, input({ down: true }), w);
      stepPlayer(p, input({ down: true, jumpPressed: true, jumpHeld: true }), w);
    }
    expect(p.spinrev).toBeGreaterThan(5);
    expect(p.x).toBe(100);
    const ev = stepPlayer(p, input(), w);
    expect(ev.spindashReleased).toBe(true);
    expect(p.rolling).toBe(true);
    expect(p.gsp).toBeGreaterThanOrEqual(PHYS.spindashBase + 2);
    expect(p.gsp).toBeLessThanOrEqual(PHYS.spindashBase + PHYS.spindashMaxRev / 2);
  });

  it('choca contra una pared y empuja', () => {
    const w = flatWorld((b) => b.rect(600, 300, 640, 400));
    const p = standingAt(400);
    run(p, w, 200, input({ right: true }));
    expect(p.gsp).toBe(0);
    expect(p.x).toBeLessThanOrEqual(600 - PHYS.pushRadius - 1 + 1);
    expect(p.x).toBeGreaterThan(585);
    expect(p.pushing).toBe(true);
  });

  it('no puede saltar con el techo pegado', () => {
    const w = flatWorld((b) => b.rect(200, 300, 400, REST - PHYS.standHeightRadius - 2));
    const p = standingAt(300);
    stepPlayer(p, input(), w);
    stepPlayer(p, input({ jumpPressed: true, jumpHeld: true }), w);
    expect(p.grounded).toBe(true);
  });

  it('salto contra el techo: rebota y cae', () => {
    const w = flatWorld((b) => b.rect(200, 300, 400, 330));
    const p = standingAt(300);
    let hit = false;
    for (let f = 0; f < 80; f++) {
      const ev = stepPlayer(p, input({ jumpPressed: f === 0, jumpHeld: true }), w);
      hit ||= ev.hitCeiling;
      expect(p.y - p.heightRadius).toBeGreaterThanOrEqual(330 - 1);
    }
    expect(hit).toBe(true);
    expect(p.grounded).toBe(true);
  });

  it('cae de un borde y aterriza más abajo', () => {
    const w = flatWorld((b) => b.rect(0, 300, 400, 400));
    const p = standingAt(300, 300);
    run(p, w, 120, input({ right: true }));
    expect(p.grounded).toBe(true);
    expect(p.y).toBe(REST);
  });

  it('plataforma atravesable: se pasa desde abajo y se pisa desde arriba', () => {
    const w = flatWorld((b) => b.rect(250, 330, 350, 338, 'top'));
    const p = standingAt(300);
    let wasAbove = false;
    for (let f = 0; f < 120; f++) {
      stepPlayer(p, input({ jumpPressed: f === 0, jumpHeld: true }), w);
      if (p.y + p.heightRadius < 330) wasAbove = true;
    }
    expect(wasAbove).toBe(true);
    expect(p.grounded).toBe(true);
    expect(p.y + p.heightRadius).toBe(329);
  });
});

describe('modo vuelo (debug)', () => {
  it('se mueve libre, atraviesa paredes y queda en el aire', async () => {
    const { flyStep } = await import('../../src/physics/player/playerPhysics');
    const p = standingAt(300);
    for (let i = 0; i < 10; i++) flyStep(p, input({ down: true, right: true, jumpHeld: true }));
    expect(p.x).toBe(300 + 10 * PHYS.flyFastSpeed);
    expect(p.y).toBe(REST + 10 * PHYS.flyFastSpeed);
    expect(p.grounded).toBe(false);
  });
});

describe('balanceo en el borde', () => {
  it('detecta el borde y de qué lado está', () => {
    const w = flatWorld((b) => b.clear(500, 0, 2048, 512));
    const right = standingAt(495);
    run(right, w, 3, input());
    expect(right.balancing).toBe(true);
    expect(right.edgeSide).toBe(1);
  });

  it('en una pendiente no hace equilibrio (el sensor de abajo queda lejos, pero hay piso)', () => {
    const slope = Math.tan((24 * Math.PI) / 180);
    const w = flatWorld((b) => b.clear(0, 0, 2048, 512).columns(0, 1000, (x) => Math.round(500 - x * slope)));
    const p = standingAt(600, Math.round(500 - 600 * slope) - 12);
    run(p, w, 12, input());
    // Quieta en la pendiente (menos de slopeStandStillAngle: no resbala).
    p.gsp = p.xsp = p.ysp = 0;
    let balanced = false;
    for (let i = 0; i < 60; i++) {
      stepPlayer(p, input(), w);
      if (p.grounded && p.balancing) balanced = true;
    }
    expect(p.gsp).toBe(0);
    expect(p.grounded).toBe(true);
    expect(balanced).toBe(false);
  });
});

describe('daño, muerte, resortes y pantuflas', () => {
  it('herida: sale despedida hacia atrás sin control y frena al tocar el piso', () => {
    const w = flatWorld();
    const p = standingAt(500);
    p.gsp = 5;
    p.rolling = false;
    hurtPlayer(p, 520);
    expect(p.hurt).toBe(true);
    expect(p.grounded).toBe(false);
    expect(p.xsp).toBe(-PHYS.hurtXSpeed);
    expect(p.ysp).toBe(-PHYS.hurtYSpeed);
    let recovered = false;
    for (let i = 0; i < 120 && !recovered; i++) {
      // Apretar hacia adelante no cambia nada mientras está herida.
      const ev = stepPlayer(p, input({ right: true }), w);
      if (!recovered && !ev.recovered) expect(p.xsp).toBe(-PHYS.hurtXSpeed);
      recovered = ev.recovered;
    }
    expect(recovered).toBe(true);
    expect(p.hurt).toBe(false);
    expect(p.grounded).toBe(true);
    expect(p.gsp).toBe(0);
    expect(p.x).toBeLessThan(500);
  });

  it('herida rodando: vuelve a la hitbox de pie', () => {
    const w = flatWorld();
    const p = standingAt(500);
    run(p, w, 40, input({ right: true }));
    stepPlayer(p, input({ down: true }), w);
    expect(p.rolling).toBe(true);
    hurtPlayer(p, 400);
    expect(p.rolling).toBe(false);
    expect(p.heightRadius).toBe(PHYS.standHeightRadius);
    expect(p.xsp).toBe(PHYS.hurtXSpeed);
  });

  it('muerta: sube y cae atravesando el piso', () => {
    const w = flatWorld();
    const p = standingAt(500);
    const y0 = p.y;
    killPlayer(p);
    stepPlayer(p, NO_INPUT, w);
    expect(p.y).toBeLessThan(y0);
    run(p, w, 200, NO_INPUT);
    expect(p.y).toBeGreaterThan(600);
    expect(p.dead).toBe(true);
  });

  it('resorte: sale de pie, no corta el salto al soltar y aterriza normal', () => {
    const w = flatWorld();
    const p = standingAt(500);
    launchPlayer(p, 0, -10);
    expect(p.sprung).toBe(true);
    expect(p.jumping).toBe(false);
    stepPlayer(p, NO_INPUT, w);
    expect(p.ysp).toBeLessThan(-9); // no se cortó a jumpReleaseSpeed
    run(p, w, 200, NO_INPUT);
    expect(p.grounded).toBe(true);
    expect(p.sprung).toBe(false);
  });

  it('empujón en el piso fija la velocidad y bloquea el control', () => {
    const w = flatWorld();
    const p = standingAt(500);
    pushPlayer(p, -10, 16);
    expect(p.gsp).toBe(-10);
    expect(p.facing).toBe(-1);
    stepPlayer(p, input({ right: true }), w);
    expect(p.gsp).toBeLessThan(-9.9);
  });

  it('pantuflas veloces: velocidad máxima mayor', () => {
    const w = flatWorld();
    const normal = standingAt(100);
    const shoes = standingAt(100);
    shoes.speedShoes = true;
    run(normal, w, 200, input({ right: true }));
    run(shoes, w, 200, input({ right: true }));
    expect(normal.gsp).toBe(PHYS.topSpeed);
    expect(shoes.gsp).toBe(PHYS.shoesTopSpeed);
  });
});

describe('caída rápida sobre un tablón fino', () => {
  it('aterriza en un tablón atravesable de 8 px aunque caiga a velocidad máxima', () => {
    const world = flatWorld((b) => b.rect(200, 200, 400, 208, 'top'));
    for (let start = 0; start < 16; start++) {
      const p = standingAt(300);
      p.grounded = false;
      p.y = 60 + start;
      p.ysp = PHYS.maxFallSpeed;
      run(p, world, 40, NO_INPUT);
      expect(p.grounded, `desde y ${p.y}`).toBe(true);
      expect(p.y + p.heightRadius + 1).toBe(200);
    }
  });

  it('subiendo, lo sigue atravesando', () => {
    const world = flatWorld((b) => b.rect(200, 300, 400, 308, 'top'));
    const p = standingAt(300);
    p.grounded = false;
    p.y = 330;
    p.ysp = -12;
    run(p, world, 6, NO_INPUT);
    expect(p.y).toBeLessThan(300);
  });
});
