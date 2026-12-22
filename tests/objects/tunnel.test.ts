import { describe, expect, it } from 'vitest';
import { CarLane } from '../../src/objects/CarLane';
import { box } from '../../src/objects/geometry';
import { Leak } from '../../src/objects/Leak';
import { OBJ } from '../../src/objects/objectConstants';
import { Tube } from '../../src/objects/Tube';
import { PHYS } from '../../src/physics/constants';
import { PlayerBody } from '../../src/physics/player/PlayerBody';

function standing(x: number, floor: number): PlayerBody {
  const p = new PlayerBody(x, floor - 1 - PHYS.standHeightRadius);
  p.grounded = true;
  p.angle = 0;
  return p;
}

describe('tubo', () => {
  it('adentro rueda sí o sí hacia su lado, por lo menos a la velocidad mínima', () => {
    const t = new Tube(0, 100, 200, 60, 1);
    const p = standing(50, 160);
    p.gsp = 1;
    expect(t.interact(p)).toBe(true);
    expect(p.rolling).toBe(true);
    expect(p.gsp).toBe(OBJ.tube.minSpeed);
    // Ya rodando no vuelve a avisar; no frena a quien va más rápido.
    p.gsp = 10;
    expect(t.interact(p)).toBe(false);
    expect(p.gsp).toBe(10);
  });

  it('afuera no hace nada', () => {
    const t = new Tube(0, 100, 200, 60, -1);
    const p = standing(300, 160);
    expect(t.interact(p)).toBe(false);
    expect(p.rolling).toBe(false);
  });
});

describe('carril de autos', () => {
  it('avisa con la bocina, cruza el carril y vuelve a esperar', () => {
    const lane = new CarLane(100, 500, 300, 1);
    let horn = -1;
    let f = 0;
    for (; f < OBJ.car.period * 2 && horn < 0; f++) if (lane.step() === 'horn') horn = f;
    expect(horn).toBeGreaterThan(0);
    expect(lane.carBox()).toBeNull();
    for (let i = 0; i < OBJ.car.warn; i++) lane.step();
    expect(lane.state).toBe('drive');
    const b = lane.carBox();
    expect(b?.y1).toBe(300);
    // Lastima a quien está en el carril cuando pasa.
    let hit = false;
    for (let i = 0; i < 200 && lane.state === 'drive'; i++) {
      lane.step();
      if (lane.hurts(box(300, 290, 8, 10))) hit = true;
    }
    expect(hit).toBe(true);
    expect(lane.state).toBe('wait');
  });

  it('saltando por encima no lastima', () => {
    const lane = new CarLane(0, 400, 300, -1);
    for (let i = 0; i < 1000; i++) {
      lane.step();
      expect(lane.hurts(box(200, 300 - OBJ.car.height - 20, 8, 10))).toBe(false);
    }
  });
});

describe('filtración', () => {
  it('gotea, larga el chorro y el chorro frena en el piso y aplasta en el aire', () => {
    const leak = new Leak(100, 50, 200);
    let gush = false;
    for (let i = 0; i < OBJ.leak.drip + 5 && !gush; i++) gush = leak.step() === 'gush';
    expect(gush).toBe(true);
    const p = standing(100, 200);
    p.gsp = 6;
    expect(leak.interact(p)).toBe(true);
    expect(p.gsp).toBeLessThan(6);
    const air = new PlayerBody(100, 120);
    air.grounded = false;
    air.ysp = -5;
    leak.interact(air);
    expect(air.ysp).toBeGreaterThan(-5);
    // Cuando gotea no empuja.
    for (let i = 0; i < OBJ.leak.gush; i++) leak.step();
    expect(leak.state).toBe('drip');
    expect(leak.interact(standing(100, 200))).toBe(false);
  });
});
