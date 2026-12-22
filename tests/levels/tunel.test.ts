import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { surfaceNear } from '../../scripts/levels/seat';
import { GAME_WIDTH } from '../../src/config';
import { Truck } from '../../src/entities/bosses/Truck';
import { PlaySession, type GameEvent } from '../../src/game/PlaySession';
import type { Level } from '../../src/levels/Level';
import { loadTiledLevel } from '../../src/levels/tiled/loadTiled';
import { Layer } from '../../src/physics/collision/types';
import { NO_INPUT } from '../../src/physics/player/PlayerBody';
import { input } from '../physics/helpers';

const load = (file: string) => loadTiledLevel(JSON.parse(readFileSync(join(process.cwd(), 'public', 'levels', `${file}.tmj`), 'utf8')));

/** "Bot" simple: corre a la derecha y salta si se traba o si hay un pozo adelante. */
function botRun(level: Level, maxFrames: number): { reached: boolean; deaths: number; x?: number; y?: number } {
  const s = new PlaySession({ ...level, enemies: [], boss: null });
  s.stats.lives = 99;
  let stuck = 0;
  let jumpHold = 0;
  let deaths = 0;
  let lastX = s.body.x;
  for (let f = 0; f < maxFrames; f++) {
    const p = s.body;
    if (s.arrival) return { reached: true, deaths };
    stuck = Math.abs(p.x - lastX) < 0.5 ? stuck + 1 : 0;
    lastX = p.x;
    const ahead = p.grounded && !level.map.isSolid(p.x + 40, p.y + 60, Layer.A, 'down') && !level.map.isSolid(p.x + 40, p.y + 200, Layer.A, 'down');
    if (jumpHold === 0 && p.grounded && (stuck > 10 || ahead)) jumpHold = 40;
    const evs: GameEvent[] = s.step({ p1: input({ right: true, jumpPressed: jumpHold === 40, jumpHeld: jumpHold > 0 }), p2: NO_INPUT, fly: false });
    if (jumpHold > 0) jumpHold--;
    if (evs.some((e) => e.type === 'death')) deaths++;
  }
  return { reached: false, deaths, x: s.body.x, y: s.body.y };
}

describe.each(['tunel-1', 'tunel-2'])('%s', (file) => {
  const { level, warnings } = load(file);

  it('carga sin avisos, es de la zona Túnel y tiene tubos, autos, filtraciones y cucarachas', () => {
    expect(warnings).toEqual([]);
    expect(level.art?.zone).toBe('tunel');
    expect(level.goal).toBeTruthy();
    expect(level.objects.filter((o) => o.type === 'bowl').length).toBeGreaterThanOrEqual(3);
    for (const t of ['tube', 'cars', 'leak'] as const) expect(level.objects.some((o) => o.type === t), t).toBe(true);
    expect(level.water.length).toBeGreaterThanOrEqual(1);
    const kinds = new Set(level.enemies.map((e) => e.kind));
    expect(kinds.has('roach') && kinds.has('rat') && kinds.has('vacuum')).toBe(true);
  });

  it('los objetos de piso están apoyados', () => {
    for (const o of level.objects) {
      if (o.type !== 'bowl' && o.type !== 'monitor' && o.type !== 'spring' && o.type !== 'booster') continue;
      const solid = level.map.isSolid(o.x, o.y + 1, Layer.A, 'down') || level.map.isSolid(o.x, o.y + 1, Layer.B, 'down');
      expect(solid, `${o.type} en x ${o.x}`).toBe(true);
      expect(level.map.isSolid(o.x, o.y - 2, Layer.A, 'up'), `${o.type} enterrado en x ${o.x}`).toBe(false);
    }
  });

  it('los tubos son pasajes cerrados y bajos: se pasan rodando', () => {
    for (const o of level.objects) {
      if (o.type !== 'tube') continue;
      for (let x = o.x + 40; x < o.x + o.width - 40; x += 40) {
        const floor = surfaceNear(level.map, x, 1000, 400);
        expect(floor, `piso del tubo en x ${x}`).not.toBeNull();
        if (floor === null) continue;
        expect(level.map.isSolid(x, floor - 70, Layer.A, 'up'), `techo del tubo en x ${x}`).toBe(true);
        expect(level.map.isSolid(x, floor - 36, Layer.A, 'up'), `tubo tapado en x ${x}`).toBe(false);
      }
    }
  });

  it('las filtraciones caen del techo al piso', () => {
    for (const o of level.objects) {
      if (o.type !== 'leak') continue;
      expect(level.map.isSolid(o.x, o.y - 4, Layer.A, 'up'), `techo en x ${o.x}`).toBe(true);
      expect(level.map.isSolid(o.x, o.floor + 2, Layer.A, 'down'), `piso en x ${o.x}`).toBe(true);
    }
  });

  it('se puede llegar a Santi corriendo y saltando', () => {
    const r = botRun(level, 60 * 60 * 4);
    expect(r.reached, `murió ${r.deaths} veces, quedó en ${r.x?.toFixed(0)}, ${r.y?.toFixed(0)}`).toBe(true);
  });
});

describe('jefe del Túnel (acto 2)', () => {
  const { level } = load('tunel-2');

  it('la arena es un tramo recto de ruta de un ancho de pantalla, antes de Santi', () => {
    const b = level.boss;
    if (!b || b.kind !== 'camion' || !level.goal) throw new Error('sin camión');
    expect(b.x1 - b.x0).toBe(GAME_WIDTH);
    expect(level.goal.x).toBeGreaterThan(b.x1);
    for (let x = b.x0 - 200; x < b.x1 + 100; x += 16) expect(surfaceNear(level.map, x, b.floor, 6), `piso en x ${x}`).toBe(b.floor);
  });

  it('se le gana saltando las cubiertas y el camión, y pegándole cuando se asoma', () => {
    const b = level.boss;
    if (!b) throw new Error('sin jefe');
    const s = new PlaySession({ ...level, enemies: [] });
    s.stats.lives = 99;
    s.body.x = b.x0 - 200;
    s.body.y = b.floor - 20;
    s.cam.snapTo(s.body);
    let hold = 0;
    let won = false;
    let deaths = 0;
    for (let f = 0; f < 60 * 60 * 5 && !won; f++) {
      const p = s.body;
      const fight = s.bossFight;
      const t = fight?.boss instanceof Truck ? fight.boss : null;
      let goal = b.x0 + 140;
      let jump = false;
      let high = false;
      if (s.cutscene) jump = f % 2 === 0;
      else if (!fight || fight.state === 'idle') goal = b.x0 + 140;
      else if (t && t.phase === 'fight') {
        if (t.mode === 'lean' && t.invulnerable === 0) {
          goal = t.pilotX - 12;
          if (p.grounded && hold === 0 && Math.abs(t.pilotX - p.x) < 34) jump = true;
        } else if (t.mode === 'reverse' || t.mode === 'brake') {
          goal = b.x0 + 120;
          if (t.mode === 'reverse' && p.grounded && hold === 0 && t.rear - p.x < 70) jump = high = true;
        } else goal = t.rear - 120;
        // Si quedó adelante del camión, lo salta para volver atrás.
        if (p.x > t.rear + 30) {
          goal = b.x0 + 100;
          if (p.grounded && hold === 0 && p.x - (t.x + 44) < 40) jump = high = true;
        }
        // Cubiertas que vienen rodando.
        if (t.tires.some((r) => r.x < p.x + 24 + 10 * (t.speed + 1.6 + Math.max(0, p.xsp)) && r.x > p.x - 4 && r.y > b.floor - 50) && p.grounded && hold === 0) jump = true;
      }
      // Saltitos cortos para las cubiertas y La Aspiradora; largos para pasar por encima del camión.
      if (jump && !s.cutscene) hold = high ? 34 : 10;
      const right = goal > p.x + 3;
      const left = goal < p.x - 3;
      if (hold > 0) hold--;
      const evs = s.step({ p1: input({ right, left, jumpPressed: jump, jumpHeld: hold > 0 || jump }), p2: NO_INPUT, fly: false });
      if (evs.some((e) => e.type === 'death')) deaths++;
      // Llega con croquetas (como en el juego): un golpe no la mata.
      if (s.stats.croquetas === 0 && !p.dead) s.stats.croquetas = 10;
      won = fight?.state === 'open';
    }
    expect(s.bossFight?.boss.hp, `murió ${deaths} veces`).toBe(0);
    expect(won).toBe(true);
  });
});
