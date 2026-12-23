import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { surfaceNear } from '../../scripts/levels/seat';
import { GAME_WIDTH } from '../../src/config';
import { GangBoss } from '../../src/entities/bosses/GangBoss';
import { TALLY } from '../../src/game/gameConstants';
import { PlaySession, type GameEvent } from '../../src/game/PlaySession';
import { Rival } from '../../src/game/rival';
import type { Level } from '../../src/levels/Level';
import { loadTiledLevel } from '../../src/levels/tiled/loadTiled';
import { Layer } from '../../src/physics/collision/types';
import { NO_INPUT } from '../../src/physics/player/PlayerBody';
import { input } from '../physics/helpers';

const load = (file: string) => loadTiledLevel(JSON.parse(readFileSync(join(process.cwd(), 'public', 'levels', `${file}.tmj`), 'utf8')));

/** "Bot" simple: corre a la derecha y salta si se traba o si hay un pozo adelante. */
function botRun(level: Level, maxFrames: number): { reached: boolean; deaths: number; x?: number; y?: number } {
  const s = new PlaySession({ ...level, enemies: [], boss: null, race: null });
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

describe.each(['techos-1', 'techos-2'])('%s', (file) => {
  const { level, warnings } = load(file);

  it('carga sin avisos, es de la zona Techos y tiene cables y la banda de gatos', () => {
    expect(warnings).toEqual([]);
    expect(level.art?.zone).toBe('techos');
    expect(level.goal).toBeTruthy();
    expect(level.objects.filter((o) => o.type === 'bowl').length).toBeGreaterThanOrEqual(3);
    expect(level.objects.filter((o) => o.type === 'zipline').length).toBeGreaterThanOrEqual(4);
    const kinds = new Set(level.enemies.map((e) => e.kind));
    for (const k of ['skinny', 'chubby', 'thrower', 'cicada', 'pigeon'] as const) expect(kinds.has(k), k).toBe(true);
  });

  it('los objetos de piso están apoyados', () => {
    for (const o of level.objects) {
      if (o.type === 'bowl' || o.type === 'monitor') {
        const solid = level.map.isSolid(o.x, o.y + 1, Layer.A, 'down') || level.map.isSolid(o.x, o.y + 1, Layer.B, 'down');
        expect(solid, `${o.type} en x ${o.x}`).toBe(true);
        expect(level.map.isSolid(o.x, o.y - 2, Layer.A, 'up'), `${o.type} enterrado en x ${o.x}`).toBe(false);
      }
    }
  });

  it('cada cable arranca a tiro de salto sobre un techo y termina sobre otro', () => {
    for (const o of level.objects) {
      if (o.type !== 'zipline') continue;
      const start = surfaceNear(level.map, o.x, o.y + 86, 20);
      expect(start, `techo bajo el cable en x ${o.x}`).not.toBeNull();
      expect((start ?? 0) - o.y).toBeLessThan(96);
      expect(surfaceNear(level.map, o.x1, o.y1 + 40, 20), `techo al final del cable en x ${o.x1}`).not.toBeNull();
    }
  });

  it('se puede llegar a Santi corriendo y saltando', () => {
    const r = botRun(level, 60 * 60 * 4);
    expect(r.reached, `murió ${r.deaths} veces, quedó en ${r.x?.toFixed(0)}, ${r.y?.toFixed(0)}`).toBe(true);
  });
});

describe('carrera contra El Jefe (acto 1)', () => {
  const { level } = load('techos-1');

  it('El Jefe corre todo el acto por abajo y llega primero si Arenita no lo pasa', () => {
    const r = level.race;
    if (!r || !level.goal) throw new Error('sin carrera');
    const rival = new Rival(r.x, r.y - 20, level.goal.x - 160);
    rival.start();
    for (let f = 0; f < 60 * 60 * 3 && rival.state === 'running'; f++) rival.step({ map: level.map, switchers: level.switchers }, rival.body.x - 50, level.deathY);
    expect(rival.won, `quedó en ${rival.body.x.toFixed(0)}`).toBe(true);
  });

  it('arranca con el desafío; si Arenita llega primero suma el bonus de la carrera', () => {
    const s = new PlaySession({ ...level, enemies: [] });
    s.stats.lives = 99;
    const events: GameEvent[] = [];
    for (let f = 0; f < 600 && s.rival?.state !== 'running'; f++) for (const e of s.step({ p1: input({ jumpPressed: f % 2 === 0 }), p2: NO_INPUT, fly: false })) events.push(e);
    expect(events.some((e) => e.type === 'cutscene' && e.id === 'techosRace')).toBe(true);
    expect(events.some((e) => e.type === 'race' && e.what === 'start')).toBe(true);
    // Arenita "llega" enseguida (la ponemos al lado de Santi).
    const goal = level.goal;
    if (!goal) throw new Error('sin meta');
    s.body.x = goal.x - 200;
    s.body.y = goal.y - 20;
    for (let f = 0; f < 120 && !s.arrival; f++) s.step({ p1: input({ right: true }), p2: NO_INPUT, fly: false });
    expect(s.arrival?.raced).toBe(true);
    expect(s.arrival?.raceBonus).toBe(TALLY.raceBonus);
    expect(s.rival?.won).toBe(false);
  });

  it('si El Jefe llega primero, se burla y no hay bonus', () => {
    const s = new PlaySession({ ...level, enemies: [] });
    s.stats.lives = 99;
    const rival = s.rival;
    if (!rival || !level.goal) throw new Error('sin carrera');
    const events: GameEvent[] = [];
    for (let f = 0; f < 600 && rival.state !== 'running'; f++) s.step({ p1: input({ jumpPressed: f % 2 === 0 }), p2: NO_INPUT, fly: false });
    // Arenita se queda cerca (así El Jefe no afloja) y él está por llegar.
    s.body.x = rival.finishX - 150;
    s.body.y = level.goal.y - 20;
    rival.body.x = rival.finishX - 30;
    rival.body.y = level.goal.y - 20;
    rival.body.grounded = false;
    for (let f = 0; f < 120 && !rival.won; f++) for (const e of s.step({ p1: NO_INPUT, p2: NO_INPUT, fly: false })) events.push(e);
    expect(events.some((e) => e.type === 'race' && e.what === 'lost')).toBe(true);
    s.body.x = level.goal.x - 200;
    s.body.y = level.goal.y - 20;
    for (let f = 0; f < 120 && !s.arrival; f++) s.step({ p1: input({ right: true }), p2: NO_INPUT, fly: false });
    expect(s.arrival?.raceBonus).toBe(0);
  });
});

describe('jefe de Techos (acto 2)', () => {
  const { level } = load('techos-2');

  it('el techo del tanque es un tramo plano de un ancho de pantalla, antes de Santi', () => {
    const b = level.boss;
    if (!b || b.kind !== 'tanque' || !level.goal) throw new Error('sin tanque');
    expect(b.x1 - b.x0).toBe(GAME_WIDTH);
    expect(level.goal.x).toBeGreaterThan(b.x1);
    for (let x = b.x0 - 100; x < b.x1 + 100; x += 16) expect(surfaceNear(level.map, x, b.floor, 6), `piso en x ${x}`).toBe(b.floor);
  });

  it('se le gana esquivando sus saltos y pegándole cuando queda mareado', () => {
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
    let flee: number | null = null;
    let lastMode: string | null = null;
    for (let f = 0; f < 60 * 60 * 5 && !won; f++) {
      const p = s.body;
      const fight = s.bossFight;
      const boss = fight?.boss instanceof GangBoss ? fight.boss : null;
      let goal = b.x0 + 60;
      let jump = false;
      let hop = false;
      let tileHop = false;
      if (s.cutscene) jump = f % 2 === 0;
      else if (boss && boss.phase === 'fight') {
        if (boss.mode === 'leap' || boss.mode === 'reland') {
          // Se corre de donde va a caer (de nuevo en cada salto).
          if (boss.mode === 'leap' && lastMode !== 'leap') flee = null;
          flee ??= p.x < (b.x0 + b.x1) / 2 ? b.x1 - 60 : b.x0 + 60;
          goal = flee;
        } else {
          flee = null;
          if (boss.mode === 'dizzy') {
            goal = boss.x;
            // Saltito corto: cae encima.
            if (p.grounded && hold === 0 && Math.abs(boss.x - p.x) < 20 + 3 * Math.abs(p.gsp)) jump = hop = true;
          } else if (boss.mode === 'perch' || boss.mode === 'crouch') goal = b.x0 + 60;
          else goal = p.x;
        }
        if (boss.tiles.some((t) => Math.abs(t.x - p.x) < 36 && Math.sign(p.x - t.x) === Math.sign(t.vx)) && p.grounded && hold === 0) jump = tileHop = true;
      }
      lastMode = boss?.mode ?? null;
      if (jump && !s.cutscene) hold = hop ? 2 : tileHop ? 8 : 20;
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
