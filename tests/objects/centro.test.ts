import { describe, expect, it } from 'vitest';
import { Awning } from '../../src/objects/Awning';
import { Cart } from '../../src/objects/Cart';
import { Crosswalk } from '../../src/objects/Crosswalk';
import { box } from '../../src/objects/geometry';
import { LooseTile } from '../../src/objects/LooseTile';
import { OBJ } from '../../src/objects/objectConstants';
import { PHYS } from '../../src/physics/constants';
import { PlayerBody } from '../../src/physics/player/PlayerBody';

function standing(x: number, floor: number): PlayerBody {
  const p = new PlayerBody(x, floor - 1 - PHYS.standHeightRadius);
  p.grounded = true;
  p.angle = 0;
  return p;
}

describe('baldosa floja', () => {
  it('al pisarla salpica y frena una vez; vuelve a salpicar cuando quedó libre', () => {
    const t = new LooseTile(100, 200);
    const p = standing(108, 200);
    p.gsp = 6;
    expect(t.interact(p)).toBe(true);
    expect(p.gsp).toBeCloseTo(6 * OBJ.tile.drag);
    expect(t.splash).toBe(OBJ.tile.splash);
    // Sigue encima: no vuelve a frenar.
    t.step();
    expect(t.interact(p)).toBe(false);
    // Se va y vuelve.
    for (let i = 0; i < OBJ.tile.rearm; i++) t.step();
    expect(t.interact(p)).toBe(true);
  });

  it('en el aire o al lado no hace nada', () => {
    const t = new LooseTile(100, 200);
    const air = standing(108, 200);
    air.grounded = false;
    expect(t.interact(air)).toBe(false);
    expect(t.interact(standing(160, 200))).toBe(false);
  });
});

describe('senda con semáforo', () => {
  const run = (c: Crosswalk, n: number) => {
    let red = 0;
    for (let i = 0; i < n; i++) if (c.step() === 'red') red++;
    return red;
  };

  it('en verde no pasa nada; titila, se pone en rojo y pasan autos que lastiman; vuelve a verde', () => {
    const k = OBJ.crosswalk;
    const c = new Crosswalk(0, 200, 300, 1);
    const p = box(100, 290, 8, 10);
    run(c, k.walk - 1);
    expect(c.state).toBe('walk');
    expect(c.hurts(p)).toBeNull();
    run(c, 1);
    expect(c.state).toBe('blink');
    expect(run(c, k.blink)).toBe(1);
    expect(c.state).toBe('traffic');
    run(c, 30);
    expect(c.cars.length).toBeGreaterThan(0);
    let hit = false;
    for (let i = 0; i < k.traffic && !hit; i++) {
      c.step();
      hit = c.hurts(p) !== null;
    }
    expect(hit).toBe(true);
    run(c, k.traffic + 200 / k.speed + 10);
    expect(c.state).toBe('walk');
    expect(c.cars).toEqual([]);
  });

  it('el desfase atrasa el ciclo', () => {
    const c = new Crosswalk(0, 200, 300, -1, 40);
    run(c, OBJ.crosswalk.walk);
    expect(c.state).toBe('walk');
    expect(c.lightX).toBe(200);
  });
});

describe('toldo', () => {
  it('quien cae encima rebota para arriba', () => {
    const a = new Awning(0, 100, 64);
    const p = standing(32, 100);
    p.gsp = 3;
    expect(a.interact(p)).toBe(true);
    expect(p.grounded).toBe(false);
    expect(p.ysp).toBe(-OBJ.awning.power);
    expect(p.xsp).toBe(3);
    expect(a.solidAt(10, 100, 'up')).toBe(false);
    expect(a.solidAt(10, 100, 'down')).toBe(true);
  });
});

describe('carrito de súper', () => {
  it('va de punta a punta, para en cada una y lleva a quien va encima', () => {
    const c = new Cart(100, 200, 300);
    const p = standing(100, c.top);
    const startX = p.x;
    c.step([p]);
    for (let i = 0; i < 200 && c.dir > 0; i++) c.step([]);
    expect(c.x).toBe(200);
    expect(c.dir).toBe(-1);
    expect(p.x).toBeGreaterThan(startX);
    const x = c.x;
    for (let i = 0; i < OBJ.cart.pause - 5; i++) c.step([]);
    expect(c.x).toBe(x);
    for (let i = 0; i < 200 && c.dir < 0; i++) c.step([]);
    expect(c.x).toBe(100);
  });
});
