import { describe, expect, it } from 'vitest';
import { FenceDog } from '../../src/objects/FenceDog';
import { Hose } from '../../src/objects/Hose';
import { OBJ } from '../../src/objects/objectConstants';
import { ObjectWorld } from '../../src/objects/ObjectWorld';
import { Sandpit } from '../../src/objects/Sandpit';
import { Seesaw } from '../../src/objects/Seesaw';
import { Swing } from '../../src/objects/Swing';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { NO_INPUT, PlayerBody, noEvents } from '../../src/physics/player/PlayerBody';
import { stepPlayer } from '../../src/physics/player/playerPhysics';
import { input } from '../physics/helpers';

const FLOOR = 384;
const world = () => ({ map: new LevelBuilder(1600, 400).rect(0, FLOOR, 1600, 400).build(), switchers: [] });

/** Arenita parada en el piso en x. */
function standing(x: number): PlayerBody {
  const p = new PlayerBody(x, FLOOR - 20);
  const w = world();
  for (let i = 0; i < 30; i++) stepPlayer(p, NO_INPUT, w);
  expect(p.grounded).toBe(true);
  return p;
}

describe('hamaca', () => {
  it('se hamaca sola un poquito, sin crecer ni apagarse', () => {
    const s = new Swing(200, 100);
    let max = 0;
    for (let i = 0; i < 2000; i++) {
      s.step();
      if (i > 1000) max = Math.max(max, Math.abs(s.angle));
    }
    expect(max).toBeGreaterThan(OBJ.swing.idleAmplitude * 0.7);
    expect(max).toBeLessThan(OBJ.swing.idleAmplitude * 1.3);
  });

  it('saltando contra el asiento se sube, se hamaca cada vez más alto y sale despedida', () => {
    const s = new Swing(200, 100);
    const p = new PlayerBody(s.seatX, s.seatY - 10);
    p.grounded = false;
    p.jumping = true;
    expect(s.interact(p)).toBe(true);
    expect(p.hanging).toBe(true);
    const w = world();
    let best = 0;
    let at = 0;
    for (let i = 0; i < 400; i++) {
      s.step();
      stepPlayer(p, NO_INPUT, w);
      expect(p.x).toBeCloseTo(s.seatX, 5);
      if (Math.abs(s.seatVx) > best) {
        best = Math.abs(s.seatVx);
        at = i;
      }
    }
    expect(s.amplitude).toBeGreaterThan(1);
    expect(at).toBeGreaterThan(100);
    // Salta cuando el asiento pasa por abajo, a toda velocidad.
    let guard = 0;
    while (Math.abs(s.angle) > 0.08 && guard++ < 200) {
      s.step();
      stepPlayer(p, NO_INPUT, w);
    }
    s.step();
    stepPlayer(p, input({ jumpPressed: true, jumpHeld: true }), w);
    s.step();
    expect(p.hanging).toBe(false);
    expect(s.rider).toBeNull();
    expect(Math.abs(p.xsp)).toBeGreaterThan(5);
    expect(p.ysp).toBeLessThan(-3);
    // No se vuelve a subir enseguida.
    expect(s.interact(p)).toBe(false);
  });

  it('en el piso no se sube', () => {
    const s = new Swing(200, FLOOR - OBJ.swing.chain - OBJ.swing.seatClearance);
    const p = standing(s.seatX);
    expect(s.interact(p)).toBe(false);
  });
});

describe('subibaja', () => {
  it('cayendo en la punta alta la tira bien alto y da vuelta la tabla', () => {
    const s = new Seesaw(400, FLOOR, -1);
    expect(s.highX).toBe(400 + OBJ.seesaw.halfLength);
    const p = new PlayerBody(s.highX, FLOOR - OBJ.seesaw.rise - 10);
    p.grounded = false;
    p.ysp = 5;
    expect(s.interact(p)).toBe(true);
    expect(s.down).toBe(1);
    expect(p.ysp).toBeLessThanOrEqual(-OBJ.seesaw.minLaunch);
    // Ahora la punta alta es la otra.
    expect(s.highX).toBe(400 - OBJ.seesaw.halfLength);
  });

  it('más fuerte cae, más alto sale (con tope)', () => {
    const launch = (fall: number) => {
      const s = new Seesaw(400, FLOOR, -1);
      const p = new PlayerBody(s.highX, FLOOR - OBJ.seesaw.rise - 10);
      p.grounded = false;
      p.ysp = fall;
      s.interact(p);
      return -p.ysp;
    };
    expect(launch(8)).toBeGreaterThan(launch(4));
    expect(launch(16)).toBe(OBJ.seesaw.maxLaunch);
  });

  it('subiendo (saltando por abajo) no hace nada', () => {
    const s = new Seesaw(400, FLOOR, -1);
    const p = new PlayerBody(s.highX, FLOOR - OBJ.seesaw.rise - 10);
    p.grounded = false;
    p.ysp = -4;
    expect(s.interact(p)).toBe(false);
  });
});

describe('arenero', () => {
  it('frena a quien entra corriendo y avisa una sola vez', () => {
    const pit = new Sandpit(300, 500, FLOOR);
    const p = standing(320);
    p.gsp = 8;
    expect(pit.interact(p)).toBe('enter');
    expect(p.gsp).toBeLessThan(8);
    for (let i = 0; i < 20; i++) expect(pit.interact(p)).toBeNull();
    expect(p.gsp).toBeCloseTo(OBJ.sandpit.maxSpeed, 5);
  });

  it('afuera, o en el aire, no frena', () => {
    const pit = new Sandpit(300, 500, FLOOR);
    const p = standing(600);
    p.gsp = 8;
    expect(pit.interact(p)).toBeNull();
    expect(p.gsp).toBe(8);
  });
});

describe('manguera', () => {
  it('avisa goteando y después larga un chorro que tira para arriba', () => {
    const h = new Hose(300, FLOOR, 96);
    const p = standing(300);
    let sprayed = -1;
    for (let i = 0; i < 400 && sprayed < 0; i++) {
      expect(h.interact(p)).toBe(false);
      if (h.step() === 'spray') sprayed = i;
    }
    expect(sprayed).toBe(OBJ.hose.idle + OBJ.hose.warn - 1);
    expect(h.interact(p)).toBe(true);
    expect(p.grounded).toBe(false);
    expect(p.ysp).toBe(-OBJ.hose.lift);
  });

  it('el chorro se corta solo', () => {
    const h = new Hose(300, FLOOR, 96);
    for (let i = 0; i < OBJ.hose.idle + OBJ.hose.warn + OBJ.hose.spray; i++) h.step();
    expect(h.state).toBe('idle');
  });
});

describe('perro tras la reja', () => {
  it('duerme hasta que se acerca, ladra y la sigue sin salir de la reja', () => {
    const d = new FenceDog(400, 520, FLOOR);
    const far = standing(100);
    expect(d.track(far)).toBeNull();
    expect(d.state).toBe('sleep');
    const p = standing(300);
    expect(d.track(p)).toBe('bark');
    for (let i = 0; i < 60; i++) d.track(p);
    expect(d.x).toBe(400 + 8);
    p.x = 1000;
    for (let i = 0; i < 5; i++) d.track(p);
    expect(d.state).toBe('sleep');
  });

  it('si la alcanza, la empuja para atrás (sin lastimarla)', () => {
    const d = new FenceDog(400, 520, FLOOR);
    const p = standing(460);
    p.gsp = 4;
    p.facing = 1;
    for (let i = 0; i < 30; i++) d.track(p);
    expect(d.interact(p)).toBe(true);
    expect(p.gsp).toBe(-OBJ.dog.push);
    expect(p.controlLock).toBeGreaterThan(0);
    expect(p.hurt).toBe(false);
    // Espera antes del próximo empujón.
    expect(d.interact(p)).toBe(false);
  });

  it('a toda velocidad pasa sin que la alcance', () => {
    const d = new FenceDog(400, 520, FLOOR);
    const p = standing(460);
    for (let i = 0; i < 30; i++) d.track(p);
    p.gsp = 7;
    expect(d.interact(p)).toBe(false);
  });
});

describe('los juegos de la plaza en el mundo de objetos', () => {
  it('se arman desde las specs y avisan sus eventos', () => {
    const w = new ObjectWorld(world().map, [
      { type: 'hose', x: 300, y: FLOOR, height: 96, offset: 0 },
      { type: 'sandpit', x: 600, y: FLOOR, width: 100 },
      { type: 'dog', x: 900, y: FLOOR, width: 100 },
      { type: 'swing', x: 1200, y: 200 },
      { type: 'seesaw', x: 1400, y: FLOOR, down: 1 },
    ]);
    expect([w.hoses.length, w.sandpits.length, w.dogs.length, w.swings.length, w.seesaws.length]).toEqual([1, 1, 1, 1, 1]);
    const types = new Set<string>();
    for (let i = 0; i < 200; i++) for (const e of w.step()) types.add(e.type);
    expect(types.has('spray')).toBe(true);
    const p = standing(650);
    p.gsp = 6;
    const prev = { x: p.x, y: p.y, grounded: true };
    const ev = w.interactLeader(p, prev, noEvents());
    expect(ev.map((e) => e.type)).toContain('sand');
  });
});
