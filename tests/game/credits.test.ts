import { describe, expect, it } from 'vitest';
import { CREDITS, CREDITS_LAYOUT, CreditsRoll, creditOffsets } from '../../src/game/credits';

describe('créditos', () => {
  it('empiezan con el título y terminan agradeciendo', () => {
    expect(CREDITS[0]?.kind).toBe('title');
    expect(CREDITS[CREDITS.length - 1]?.text).toBe('¡Gracias por jugar!');
    expect(CREDITS.some((l) => l.text === 'Paraná, Entre Ríos')).toBe(true);
  });

  it('los renglones van uno abajo del otro', () => {
    const o = creditOffsets(CREDITS);
    for (let i = 1; i < o.length; i++) expect(o[i]).toBeGreaterThan(o[i - 1] ?? 0);
  });

  it('la lista sube desde abajo y frena con el último renglón en el medio', () => {
    const roll = new CreditsRoll(CREDITS, 240);
    expect(roll.lineY(0)).toBe(240);
    let frames = 0;
    while (!roll.done && frames < 100000) {
      roll.step(false);
      frames++;
    }
    expect(roll.done).toBe(true);
    expect(roll.lineY(CREDITS.length - 1)).toBeCloseTo(120, 5);
    // Dura entre medio minuto y dos minutos.
    expect(frames / 60).toBeGreaterThan(30);
    expect(frames / 60).toBeLessThan(120);
    roll.step(false);
    expect(roll.lineY(CREDITS.length - 1)).toBeCloseTo(120, 5);
  });

  it('apretando salto sube más rápido', () => {
    const a = new CreditsRoll(CREDITS, 240);
    const b = new CreditsRoll(CREDITS, 240);
    for (let i = 0; i < 60; i++) {
      a.step(false);
      b.step(true);
    }
    expect(b.scroll / a.scroll).toBeCloseTo(CREDITS_LAYOUT.fastSpeed / CREDITS_LAYOUT.speed, 5);
  });
});
