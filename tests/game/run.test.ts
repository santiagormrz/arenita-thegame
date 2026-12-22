import { describe, expect, it } from 'vitest';
import { GAME } from '../../src/game/gameConstants';
import { GameOverScreen, newRun, RUN, useContinue } from '../../src/game/run';

describe('partida y continues', () => {
  it('un continue reinicia vidas y puntaje y gasta uno', () => {
    const r = useContinue({ score: 5000, lives: 0, continues: 2 });
    expect(r).toEqual({ score: 0, lives: GAME.startLives, continues: 1 });
    expect(newRun().continues).toBe(RUN.startContinues);
  });

  it('con continues: salto = continuar, pero no en los primeros frames', () => {
    const g = new GameOverScreen(1);
    expect(g.step(true)).toBeNull();
    for (let i = 0; i < RUN.inputDelay; i++) g.step(false);
    expect(g.step(true)).toBe('continue');
  });

  it('la cuenta regresiva baja de 9 a 0 y termina en "no"', () => {
    const g = new GameOverScreen(1);
    g.step(false);
    expect(g.countdown).toBe(9);
    let r = null;
    for (let i = 0; i < RUN.continueFrames && !r; i++) r = g.step(false);
    expect(r).toBe('quit');
    expect(g.countdown).toBe(0);
  });

  it('sin continues: fin del juego y al título', () => {
    const g = new GameOverScreen(0);
    expect(g.offersContinue).toBe(false);
    let r = null;
    for (let i = 0; i < RUN.gameOverFrames && !r; i++) r = g.step(false);
    expect(r).toBe('quit');
  });
});
