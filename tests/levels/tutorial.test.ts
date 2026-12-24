import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { defaultBindings } from '../../src/core/input/bindings';
import { PlaySession } from '../../src/game/PlaySession';
import { specialStageFor } from '../../src/game/special/entry';
import { TIP_MIN_FRAMES, TIP_TEXTS, tipHint, TipPrompt, tipText } from '../../src/game/tips';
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

  it('los consejos son textos conocidos, en orden y antes de Santi', () => {
    const tips = level.tips ?? [];
    for (const t of tips) expect(TIP_TEXTS[t.id], t.id).toBeDefined();
    const xs = tips.map((t) => t.x0);
    expect(xs).toEqual([...xs].sort((a, b) => a - b));
    expect(Math.max(...xs)).toBeLessThan(level.goal?.x ?? 0);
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

describe('TipPrompt', () => {
  const tips = [
    { x0: 100, x1: 132, id: 'a' },
    { x0: 200, x1: 232, id: 'b' },
  ];
  it('sale al llegar a su x y espera a que se lo cierre', () => {
    const p = new TipPrompt(tips);
    expect(p.step(50, false)).toBeNull();
    expect(p.step(100, false)).toBe('opened');
    expect(p.current?.id).toBe('a');
    // No se cierra enseguida (el mismo salto no lo saltea).
    expect(p.step(100, true)).toBeNull();
    for (let i = 0; i < TIP_MIN_FRAMES; i++) p.step(100, false);
    expect(p.canClose).toBe(true);
    expect(p.step(100, true)).toBe('closed');
    expect(p.current).toBeNull();
  });
  it('cada consejo sale una vez y en orden, aunque se crucen varios de golpe', () => {
    const p = new TipPrompt(tips);
    const seen: string[] = [];
    for (let f = 0; f < 400; f++) {
      if (p.step(500, f % 40 === 39) === 'opened') seen.push(p.current?.id ?? '');
    }
    expect(seen).toEqual(['a', 'b']);
    expect(p.current).toBeNull();
  });
});

describe('aviso para continuar', () => {
  it('nombra Espacio si es una tecla de saltar; si no, la primera', () => {
    expect(tipHint(keys)).toBe('Presioná ESPACIO para continuar');
    expect(tipHint({ ...keys, jump: ['KeyK'] })).toBe('Presioná K para continuar');
  });
});

describe('textos para celular', () => {
  it('nombran los botones en pantalla y entran en el cartel', () => {
    for (const id of Object.keys(TIP_TEXTS)) {
      const text = tipText(id, keys, true);
      expect(text).not.toMatch(/[{}]/);
      expect(text).not.toMatch(/ESPACIO|ENTER|Flecha/i);
      const lines = text.split('\n');
      expect(lines.length).toBeLessThanOrEqual(2);
      for (const line of lines) expect(line.length).toBeLessThanOrEqual(50);
    }
    expect(tipHint(keys, true)).toBe('Tocá Saltar para continuar');
  });
});
