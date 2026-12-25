import { describe, expect, it } from 'vitest';
import { Bowl } from '../../src/objects/Bowl';
import { scatterCroquetas, LooseCroqueta } from '../../src/objects/croquetas';
import { box, sweptOverlaps } from '../../src/objects/geometry';
import { OBJ } from '../../src/objects/objectConstants';
import { PHYS } from '../../src/physics/constants';
import { NO_INPUT, PlayerBody } from '../../src/physics/player/PlayerBody';
import { stepPlayer } from '../../src/physics/player/playerPhysics';
import { input, restY, standingAt } from '../physics/helpers';
import { FLOOR, ObjTestWorld } from './helpers';

const right = input({ right: true });

/** Corre hacia la derecha hasta `speed` y la devuelve (ya en movimiento). */
function runner(w: ObjTestWorld, x: number, speed: number, roll = false): PlayerBody {
  const p = standingAt(x, FLOOR);
  p.gsp = speed;
  p.xsp = speed;
  if (roll) {
    stepPlayer(p, input({ down: true }), w.world);
  }
  return p;
}

describe('geometría', () => {
  it('el barrido detecta un objeto que se cruza entero en un paso', () => {
    const target = box(100, 0, 2, 2);
    expect(sweptOverlaps(0, 0, 200, 0, 8, 8, target)).toBe(true);
    expect(sweptOverlaps(0, 30, 200, 30, 8, 8, target)).toBe(false);
    expect(sweptOverlaps(0, 0, 50, 0, 8, 8, target)).toBe(false);
    expect(sweptOverlaps(100, -50, 100, 50, 8, 8, target)).toBe(true);
  });
});

describe('croquetas', () => {
  it('se juntan al pasar y una sola vez', () => {
    const w = new ObjTestWorld([{ type: 'croqueta', x: 300, y: FLOOR - 20 }]);
    const p = standingAt(200, FLOOR);
    w.run(p, 120, right);
    expect(w.count('croqueta')).toBe(1);
    expect(w.objects.croquetas[0]?.collected).toBe(true);
  });

  it('al desparramarse: hasta 32, no se juntan enseguida, rebotan y desaparecen', () => {
    expect(scatterCroquetas(0, 0, 50)).toHaveLength(OBJ.scatter.max);
    const ring = scatterCroquetas(0, 0, 3);
    expect(ring).toHaveLength(3);
    expect(ring[0]?.vy).toBeLessThan(0);
    expect(Math.sign(ring[0]?.vx ?? 0)).toBe(-Math.sign(ring[1]?.vx ?? 0));

    const w = new ObjTestWorld([]);
    const c = new LooseCroqueta(500, FLOOR - 40, 0, 0);
    const touch = box(500, FLOOR - 40, 8, 11);
    expect(c.tryCollect(touch)).toBe(false); // demora
    let minY = Infinity;
    let bounced = false;
    for (let i = 0; i < 100; i++) {
      c.step(w.objects.map);
      if (c.vy < 0) bounced = true;
      minY = Math.min(minY, c.y);
    }
    expect(bounced).toBe(true);
    expect(c.y).toBeLessThan(FLOOR);
    for (let i = 0; i < OBJ.scatter.lifetime; i++) c.step(w.objects.map);
    expect(c.gone).toBe(true);
  });
});

describe('monitores', () => {
  const monitor = [{ type: 'monitor' as const, x: 400, y: FLOOR, kind: 'croquetas' as const }];

  it('caminando es sólido: lo empuja y no lo rompe', () => {
    const w = new ObjTestWorld(monitor);
    const p = standingAt(300, FLOOR);
    w.run(p, 180, right);
    expect(w.count('monitor')).toBe(0);
    expect(p.x).toBeLessThan(400 - OBJ.monitor.halfWidth);
    expect(p.pushing).toBe(true);
  });

  it('rodando lo rompe y sigue de largo', () => {
    const w = new ObjTestWorld(monitor);
    const p = runner(w, 250, 8, true);
    expect(p.rolling).toBe(true);
    w.run(p, 40, NO_INPUT);
    expect(w.count('monitor')).toBe(1);
    expect(p.x).toBeGreaterThan(420);
  });

  it('saltando encima lo rompe y rebota', () => {
    const w = new ObjTestWorld(monitor);
    const p = standingAt(400, FLOOR);
    p.y -= 80;
    p.grounded = false;
    p.jumping = true;
    p.rolling = true;
    let bounced = false;
    for (let i = 0; i < 60 && !bounced; i++) {
      const ev = w.step(p, NO_INPUT);
      if (ev.some((e) => e.type === 'monitor')) bounced = p.ysp < 0;
    }
    expect(bounced).toBe(true);
  });

  it('desde abajo es techo: no se rompe', () => {
    // Monitor sobre una repisa; Arenita salta desde abajo.
    const w = new ObjTestWorld([{ type: 'monitor', x: 400, y: 300, kind: 'croquetas' }], (b) => b.rect(360, 300, 440, 310, 'top'));
    const p = standingAt(400, FLOOR);
    w.run(p, 60, (f) => input({ jumpPressed: f === 0, jumpHeld: true }));
    expect(w.count('monitor')).toBe(0);
  });

  it('Alaska lo atraviesa sin romperlo', () => {
    const w = new ObjTestWorld(monitor);
    const a = runner(w, 300, 5);
    for (let i = 0; i < 60; i++) w.stepCompanion(a, right);
    expect(a.x).toBeGreaterThan(450);
    expect(w.objects.monitors[0]?.broken).toBe(false);
  });
});

describe('resortes, aceleradores, rampas y plataformas', () => {
  it('el resorte hacia arriba la lanza con su fuerza', () => {
    const w = new ObjTestWorld([{ type: 'spring', x: 400, y: FLOOR, dir: 'up', strength: 'yellow' }]);
    const p = standingAt(400, FLOOR);
    p.y -= 60;
    p.grounded = false;
    let launched = false;
    for (let i = 0; i < 60 && !launched; i++) launched = w.step(p, NO_INPUT).some((e) => e.type === 'spring');
    expect(launched).toBe(true);
    expect(p.ysp).toBe(-OBJ.spring.yellow);
    expect(p.sprung).toBe(true);
  });

  it('el resorte lateral la devuelve', () => {
    const w = new ObjTestWorld([{ type: 'spring', x: 600, y: FLOOR, dir: 'left', strength: 'yellow' }]);
    const p = runner(w, 500, 4);
    w.run(p, 40, right);
    expect(w.count('spring')).toBeGreaterThan(0);
    expect(p.gsp).toBeLessThan(0);
    expect(p.x).toBeLessThan(600);
  });

  it('el acelerador la pone a toda velocidad', () => {
    const w = new ObjTestWorld([{ type: 'booster', x: 400, y: FLOOR, dir: 1 }]);
    const p = runner(w, 340, 2);
    w.run(p, 40, NO_INPUT);
    expect(w.count('booster')).toBeGreaterThan(0);
    expect(p.gsp).toBeGreaterThan(OBJ.booster.speed - 1);
  });

  it('la rampa lanzadora la manda al aire con velocidad', () => {
    const w = new ObjTestWorld([{ type: 'ramp', x: 400, y: FLOOR, width: 96, height: 32, dir: 1 }]);
    const p = runner(w, 300, 8);
    let launched = false;
    for (let i = 0; i < 60 && !launched; i++) launched = w.step(p, right).some((e) => e.type === 'ramp');
    expect(launched).toBe(true);
    expect(p.grounded).toBe(false);
    expect(p.ysp).toBe(-OBJ.ramp.launchY);
    expect(p.xsp).toBeGreaterThanOrEqual(OBJ.ramp.launchX);
  });

  it('despacio sube la rampa y se cae del borde sin lanzar', () => {
    const w = new ObjTestWorld([{ type: 'ramp', x: 400, y: FLOOR, width: 96, height: 32, dir: 1 }]);
    const p = runner(w, 300, 2);
    w.run(p, 120, NO_INPUT);
    expect(w.count('ramp')).toBe(0);
  });

  it('la plataforma móvil la lleva', () => {
    const w = new ObjTestWorld([{ type: 'platform', x: 400, y: 300, width: 64, axis: 'x', amplitude: 40, period: 120 }]);
    const p = new PlayerBody(432, 300 - 1 - PHYS.standHeightRadius);
    w.step(p, NO_INPUT);
    expect(p.grounded).toBe(true);
    const plat = w.objects.platforms[0];
    if (!plat) throw new Error('sin plataforma');
    for (let i = 0; i < 30; i++) {
      w.step(p, NO_INPUT);
      expect(p.grounded).toBe(true);
      expect(p.x - plat.bounds.x0).toBeCloseTo(32, 0);
    }
    expect(p.x).toBeGreaterThan(460);
  });

  it('Alaska usa resortes', () => {
    const w = new ObjTestWorld([{ type: 'spring', x: 400, y: FLOOR, dir: 'up', strength: 'yellow' }]);
    const a = standingAt(400, FLOOR);
    a.y -= 40;
    a.grounded = false;
    let launched = false;
    for (let i = 0; i < 60 && !launched; i++) launched = w.stepCompanion(a, NO_INPUT).some((e) => e.type === 'spring');
    expect(launched).toBe(true);
  });
});

describe('tazón (checkpoint)', () => {
  const bowl = [{ type: 'bowl' as const, x: 600, y: FLOOR }];

  for (const speed of [1, 6, 12, 16]) {
    it(`se activa corriendo a ${speed} px/frame sin cambiar nada de Arenita`, () => {
      const w = new ObjTestWorld(bowl);
      const p = runner(w, 570, speed, speed >= 12);
      let activated = false;
      for (let i = 0; i < 400 && !activated; i++) {
        w.objects.stepPlatforms([p]);
        const prev = { x: p.x, y: p.y, grounded: p.grounded };
        w.objects.focusLeader(p);
        const ev = stepPlayer(p, NO_INPUT, w.world);
        const before = JSON.stringify(p);
        const out = w.objects.interactLeader(p, prev, ev);
        activated = out.some((e) => e.type === 'bowl');
        expect(JSON.stringify(p)).toBe(before);
      }
      expect(activated).toBe(true);
      expect(w.objects.checkpoint?.x).toBe(600);
    });
  }

  it('se activa pasando por arriba en el aire (rodando, a 16 px/frame)', () => {
    const w = new ObjTestWorld(bowl);
    const p = new PlayerBody(560, FLOOR - 50);
    p.grounded = false;
    p.rolling = true;
    p.xsp = 16;
    let activated = false;
    for (let i = 0; i < 10 && !activated; i++) activated = w.step(p, NO_INPUT).some((e) => e.type === 'bowl');
    expect(activated).toBe(true);
  });

  it('la detección es por barrido: un salto de 40 px por encima de la zona también cuenta', () => {
    const b = new Bowl(600, FLOOR);
    const p = new PlayerBody(620, restY(FLOOR));
    expect(b.check(580, restY(FLOOR), p)).toBe(true);
  });

  it('Alaska no lo activa', () => {
    const w = new ObjTestWorld(bowl);
    const a = runner(w, 500, 6);
    for (let i = 0; i < 60; i++) w.stepCompanion(a, NO_INPUT);
    expect(a.x).toBeGreaterThan(620);
    expect(w.objects.bowls[0]?.active).toBe(false);
  });

  it('se llena con la animación y queda lleno', () => {
    const w = new ObjTestWorld(bowl);
    const p = runner(w, 560, 4);
    w.run(p, 30, NO_INPUT);
    const b = w.objects.bowls[0];
    expect(b?.active).toBe(true);
    w.run(p, OBJ.bowl.fillFrames, NO_INPUT);
    expect(b?.filled).toBe(true);
  });
});

describe('Alaska y los objetos', () => {
  it('junta croquetas', () => {
    const w = new ObjTestWorld([{ type: 'croqueta', x: 300, y: FLOOR - 20 }]);
    const a = standingAt(200, FLOOR);
    const events: string[] = [];
    for (let i = 0; i < 120; i++) events.push(...w.stepCompanion(a, right).map((e) => e.type));
    expect(a.x).toBeGreaterThan(320);
    expect(events).toEqual(['croqueta']);
    expect(w.objects.croquetas[0]?.collected).toBe(true);
  });
});
