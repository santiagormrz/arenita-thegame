import { describe, expect, it } from 'vitest';
import { Cutscene, CUTSCENE } from '../../src/game/cutscene';
import { CUTSCENES } from '../../src/game/cutscenes';

const line = { kind: 'say', speaker: 'santi', text: '¡Hola, chicas!' } as const;

function run(c: Cutscene, frames: number, advance = false): string[] {
  const out: string[] = [];
  for (let i = 0; i < frames; i++) out.push(...c.step(advance));
  return out;
}

describe('escenas cortas', () => {
  it('la línea aparece letra por letra', () => {
    const c = new Cutscene([line]);
    run(c, 5);
    expect(c.visibleText.length).toBe(Math.floor(5 * CUTSCENE.charsPerFrame));
    expect(c.lineComplete).toBe(false);
    run(c, 100);
    expect(c.visibleText).toBe(line.text);
  });

  it('el salto completa la línea y después pasa a la siguiente', () => {
    const c = new Cutscene([line, { ...line, text: 'Otra' }]);
    run(c, CUTSCENE.inputDelay);
    c.step(true);
    expect(c.visibleText).toBe(line.text);
    expect(c.index).toBe(0);
    expect(c.step(true)).toEqual(['step']);
    expect(c.index).toBe(1);
  });

  it('no acepta el botón apenas empieza cada paso', () => {
    const c = new Cutscene([line]);
    run(c, CUTSCENE.inputDelay - 1, true);
    expect(c.lineComplete).toBe(false);
  });

  it('pasa sola si nadie toca nada', () => {
    const c = new Cutscene([line]);
    const ev = run(c, 60 + CUTSCENE.autoAdvanceFrames);
    expect(ev).toContain('done');
    expect(c.done).toBe(true);
    expect(c.current).toBeNull();
  });

  it('los carteles y las pausas duran sus frames', () => {
    const c = new Cutscene([
      { kind: 'card', title: 'Zona', frames: 20 },
      { kind: 'wait', frames: 10 },
    ]);
    expect(run(c, 19)).toEqual([]);
    expect(c.step(false)).toEqual(['step']);
    expect(run(c, 10)).toEqual(['step', 'done']);
  });

  it('saltear termina todo', () => {
    const c = new Cutscene(CUTSCENES.costaneraEnd);
    expect(c.skip()).toEqual(['done']);
    expect(c.done).toBe(true);
    expect(c.skip()).toEqual([]);
  });

  it('todos los guiones tienen texto', () => {
    for (const steps of Object.values(CUTSCENES)) {
      expect(steps.length).toBeGreaterThan(0);
      for (const s of steps) if (s.kind === 'say') expect(s.text.length).toBeGreaterThan(0);
    }
  });
});
