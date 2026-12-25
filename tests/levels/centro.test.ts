import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { surfaceNear } from '../../scripts/levels/seat';
import { GAME_WIDTH } from '../../src/config';
import { Bus } from '../../src/entities/bosses/Bus';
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

describe.each(['centro-1', 'centro-2'])('%s', (file) => {
  const { level, warnings } = load(file);

  it('carga sin avisos, es de la zona Centro y tiene baldosas, semáforos, toldos, carritos y bolsas', () => {
    expect(warnings).toEqual([]);
    expect(level.art?.zone).toBe('centro');
    expect(level.goal).toBeTruthy();
    expect(level.objects.filter((o) => o.type === 'bowl').length).toBeGreaterThanOrEqual(3);
    for (const t of ['tile', 'crosswalk', 'awning', 'cart'] as const) expect(level.objects.some((o) => o.type === t), t).toBe(true);
    const kinds = new Set(level.enemies.map((e) => e.kind));
    expect(kinds.has('bag') && kinds.has('pigeon') && kinds.has('rat')).toBe(true);
  });

  it('los objetos de piso están apoyados (y las baldosas y sendas, sobre vereda)', () => {
    for (const o of level.objects) {
      if (o.type === 'bowl' || o.type === 'monitor' || o.type === 'booster' || o.type === 'tile' || o.type === 'crosswalk') {
        const x = o.type === 'crosswalk' ? o.x + o.width / 2 : o.x + (o.type === 'tile' ? 8 : 0);
        const y = o.y;
        const solid = level.map.isSolid(x, y + 1, Layer.A, 'down') || level.map.isSolid(x, y + 1, Layer.B, 'down');
        expect(solid, `${o.type} en x ${x}`).toBe(true);
        expect(level.map.isSolid(x, y - 2, Layer.A, 'up'), `${o.type} enterrado en x ${x}`).toBe(false);
      }
    }
  });

  it('los toldos llevan a los balcones: rebotar en uno alcanza la ruta alta', () => {
    for (const o of level.objects) if (o.type === 'awning') expect(o.y).toBeLessThan(surfaceNear(level.map, o.x + 24, o.y + 44, 10) ?? 0);
  });

  it('se puede llegar a Santi corriendo y saltando', () => {
    const r = botRun(level, 60 * 60 * 4);
    expect(r.reached, `murió ${r.deaths} veces, quedó en ${r.x?.toFixed(0)}, ${r.y?.toFixed(0)}`).toBe(true);
  });
});

/** Desde dónde (delante del colectivo) salta alto para caer sobre La Aspiradora. */
const SPOT = 65;

describe('jefe del Centro (acto 2)', () => {
  const { level } = load('centro-2');

  it('la terminal es un tramo plano de un ancho de pantalla, antes de Santi', () => {
    const b = level.boss;
    if (!b || b.kind !== 'colectivo' || !level.goal) throw new Error('sin colectivo');
    expect(b.x1 - b.x0).toBe(GAME_WIDTH);
    expect(level.goal.x).toBeGreaterThan(b.x1);
    for (let x = b.x0 - 100; x < b.x1 + 100; x += 16) expect(surfaceNear(level.map, x, b.floor, 6), `piso en x ${x}`).toBe(b.floor);
  });

  it('se le gana saltando el colectivo y pegándole a La Aspiradora en la escotilla', () => {
    const b = level.boss;
    if (!b) throw new Error('sin jefe');
    const s = new PlaySession({ ...level, enemies: [] });
    s.stats.lives = 99;
    s.body.x = b.x0 - 150;
    s.body.y = b.floor - 20;
    s.cam.snapTo(s.body);
    let hold = 0;
    let won = false;
    let deaths = 0;
    for (let f = 0; f < 60 * 60 * 5 && !won; f++) {
      const p = s.body;
      const fight = s.bossFight;
      const bus = fight?.boss instanceof Bus ? fight.boss : null;
      let goal = (b.x0 + b.x1) / 2;
      let jump = false;
      let high = false;
      if (s.cutscene) jump = f % 2 === 0;
      else if (bus && bus.phase === 'fight') {
        const front = bus.x + bus.facing * 44;
        if (bus.mode === 'park' && bus.weakBox()) {
          // Se para frente al colectivo y salta alto por encima del frente hasta La Aspiradora.
          const spot = front + bus.facing * SPOT;
          goal = p.grounded ? spot : bus.pilotX;
          if (p.grounded && hold === 0 && Math.abs(spot - p.x) < 14) jump = high = true;
        } else if (bus.mode === 'honk' || bus.mode === 'charge') {
          // Se para frente al colectivo, lejos, y lo salta cuando llega.
          goal = (b.x0 + b.x1) / 2;
          const gap = (p.x - front) * bus.facing;
          if (bus.mode === 'charge' && gap > 0 && gap < 30 + 6 * Math.abs(bus.vx) && p.grounded && hold === 0) jump = high = true;
        } else goal = bus.x - bus.facing * 80;
        // Conos que caen cerca.
        if (bus.cones.some((c) => Math.abs(c.x - p.x) < 30 && c.y > b.floor - 40) && p.grounded && hold === 0) jump = true;
      }
      if (jump && !s.cutscene) hold = high ? 34 : 10;
      const right = goal > p.x + 3;
      const left = goal < p.x - 3;
      if (hold > 0) hold--;
      const evs = s.step({ p1: input({ right, left, jumpPressed: jump, jumpHeld: hold > 0 || jump }), p2: NO_INPUT, fly: false });
      if (evs.some((e) => e.type === 'death')) deaths++;
      if (s.stats.croquetas === 0 && !p.dead) s.stats.croquetas = 10;
      won = fight?.state === 'open';
    }
    expect(s.bossFight?.boss.hp, `murió ${deaths} veces`).toBe(0);
    expect(won).toBe(true);
  });
});
