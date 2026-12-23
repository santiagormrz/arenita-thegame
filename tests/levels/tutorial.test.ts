import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { defaultBindings } from '../../src/core/input/bindings';
import { PlaySession } from '../../src/game/PlaySession';
import { specialStageFor } from '../../src/game/special/entry';
import { activeTip, TIP_TEXTS, tipText } from '../../src/game/tips';
import { FIRST_LEVEL, firstPlay, nextLevel, TUTORIAL_LEVEL } from '../../src/levels/catalog';
import { loadTiledLevel } from '../../src/levels/tiled/loadTiled';
import { NO_INPUT } from '../../src/physics/player/PlayerBody';
import { input } from '../physics/helpers';

const { level, warnings } = loadTiledLevel(JSON.parse(readFileSync(join(process.cwd(), 'public', 'levels', 'tutorial.tmj'), 'utf8')));
const keys = defaultBindings(0).keys;

describe('tutorial (Primeros pasos)', () => {
  it('carga sin avisos, con inicio, meta, tazón y consejos', () => {
    expect(warnings).toEqual([]);
    expect(level.goal).toBeTruthy();
    expect(level.objects.some((o) => o.type === 'bowl')).toBe(true);
    expect(level.tips?.length).toBeGreaterThanOrEqual(8);
  });

  it('hay un consejo en todo el recorrido, y todos son textos conocidos', () => {
    const tips = level.tips ?? [];
    for (let x = 0; x < (level.goal?.x ?? 0); x += 8) expect(activeTip(tips, x), `sin consejo en x ${x}`).not.toBeNull();
    for (const t of tips) expect(TIP_TEXTS[t.id], t.id).toBeDefined();
  });

  it('los consejos entran en el cartel (renglones de hasta 50 letras, a lo sumo 2)', () => {
    for (const t of level.tips ?? []) {
      const lines = tipText(t.id, keys).split('\n');
      expect(lines.length, t.id).toBeLessThanOrEqual(2);
      for (const l of lines) expect(l.length, `${t.id}: ${l}`).toBeLessThanOrEqual(50);
    }
  });

  it('no alcanza para la etapa especial', () => {
    const croquetas = level.objects.filter((o) => o.type === 'croqueta').length;
    expect(specialStageFor(croquetas + 10, 0)).toBeNull();
  });

  it('se llega a Santi corriendo y saltando lo que traba', () => {
    const s = new PlaySession({ ...level, enemies: [] });
    let hold = 0;
    let lastX = s.body.x;
    let stuck = 0;
    let reached = false;
    for (let f = 0; f < 60 * 60 && !reached; f++) {
      const p = s.body;
      stuck = Math.abs(p.x - lastX) < 0.5 ? stuck + 1 : 0;
      lastX = p.x;
      if (hold === 0 && p.grounded && stuck > 10) hold = 40;
      s.step({ p1: input({ right: true, jumpPressed: hold === 40, jumpHeld: hold > 0 }), p2: NO_INPUT, fly: false });
      if (hold > 0) hold--;
      reached = s.arrival !== null;
    }
    expect(reached).toBe(true);
  });
});

describe('flujo del tutorial', () => {
  it('"Jugar" arranca por el tutorial hasta terminarlo', () => {
    expect(firstPlay([])).toBe(TUTORIAL_LEVEL);
    expect(firstPlay([TUTORIAL_LEVEL])).toBe(FIRST_LEVEL);
  });
  it('después del tutorial viene el primer acto', () => expect(nextLevel(TUTORIAL_LEVEL)).toBe(FIRST_LEVEL));
});

describe('textos de los consejos', () => {
  it('cambian las teclas por las del jugador', () => {
    const t = tipText('carga', keys);
    expect(t).not.toMatch(/[{}]/);
    expect(t).toContain('ABAJO');
    expect(tipText('saltar', { ...keys, jump: ['KeyK'] })).toContain('K para saltar');
  });
  it('un texto que no es clave se muestra tal cual', () => expect(tipText('Hola', keys)).toBe('Hola'));
});
