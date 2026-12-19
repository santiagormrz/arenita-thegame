import { describe, expect, it } from 'vitest';
import { ARENITA_ANIMATIONS } from '../../../src/art/sprites/arenita';
import { ANIM } from '../../../src/entities/player/animConstants';
import {
  frameDuration,
  PlayerAnimator,
  selectAnimation,
  snapRotation,
  type AnimSource,
} from '../../../src/entities/player/animator';

function src(over: Partial<AnimSource> = {}): AnimSource {
  return {
    gsp: 0, xsp: 0, grounded: true, rolling: false, jumping: false, spindashing: false,
    skidding: false, pushing: false, balancing: false, edgeSide: 0, crouching: false,
    lookingUp: false, facing: 1, visualAngle: 0, ...over,
  };
}

describe('selectAnimation', () => {
  it('elige según velocidad de suelo', () => {
    expect(selectAnimation(src(), 0)).toBe('idle');
    expect(selectAnimation(src({ gsp: 2 }), 0)).toBe('walk');
    expect(selectAnimation(src({ gsp: -6 }), 0)).toBe('run');
    expect(selectAnimation(src({ gsp: 12 }), 0)).toBe('sprint');
  });
  it('prioriza estados especiales', () => {
    expect(selectAnimation(src({ spindashing: true, rolling: true }), 0)).toBe('spindash');
    expect(selectAnimation(src({ rolling: true, gsp: 5 }), 0)).toBe('ball');
    expect(selectAnimation(src({ grounded: false, jumping: true }), 0)).toBe('ball');
    expect(selectAnimation(src({ grounded: false, xsp: 3 }), 0)).toBe('run');
    expect(selectAnimation(src({ skidding: true, gsp: 3 }), 0)).toBe('skid');
    expect(selectAnimation(src({ pushing: true }), 0)).toBe('push');
    expect(selectAnimation(src({ balancing: true }), 0)).toBe('balance');
    expect(selectAnimation(src({ crouching: true }), 0)).toBe('crouch');
    expect(selectAnimation(src({ lookingUp: true }), 0)).toBe('lookUp');
  });
  it('aburrimiento: se echa, bosteza y se duerme', () => {
    expect(selectAnimation(src(), ANIM.lieAfter)).toBe('lie');
    expect(selectAnimation(src(), ANIM.yawnAfter)).toBe('yawn');
    expect(selectAnimation(src(), ANIM.sleepAfter)).toBe('sleep');
  });
  it('todas las animaciones elegibles existen en la hoja', () => {
    for (const n of ['idle', 'walk', 'run', 'sprint', 'ball', 'spindash', 'skid', 'push', 'balance',
      'crouch', 'lookUp', 'lie', 'yawn', 'sleep', 'hurt', 'death', 'celebrate']) {
      expect(ARENITA_ANIMATIONS[n], n).toBeDefined();
    }
  });
});

describe('frameDuration', () => {
  it('fija, por velocidad y propia', () => {
    expect(frameDuration({ frames: ['a'], timing: { kind: 'fixed', frames: 6 }, loop: true }, 0, 9)).toBe(6);
    const sp = { frames: ['a'], timing: { kind: 'speed', base: 8, min: 1 }, loop: true } as const;
    expect(frameDuration(sp, 0, 2)).toBe(6);
    expect(frameDuration(sp, 0, -20)).toBe(1);
    expect(frameDuration({ ...sp, durations: [99] }, 0, 2)).toBe(99);
  });
});

describe('snapRotation', () => {
  it('cuantiza a 45° con zona muerta cerca del piso', () => {
    expect(snapRotation(10)).toBe(0);
    expect(snapRotation(350)).toBe(0);
    expect(snapRotation(30)).toBe(45);
    expect(snapRotation(80)).toBe(90);
    expect(snapRotation(170)).toBe(180);
    expect(snapRotation(300)).toBe(315);
  });
});

describe('PlayerAnimator', () => {
  it('avanza cuadros con el tiempo y repite', () => {
    const a = new PlayerAnimator(ARENITA_ANIMATIONS);
    const seen = new Set<string>();
    for (let i = 0; i < 200; i++) seen.add(a.step(src({ gsp: 2 })).frame);
    expect(seen.size).toBe(ARENITA_ANIMATIONS.walk?.frames.length);
  });
  it('el parpadeo llega tras la duración del primer cuadro', () => {
    const a = new PlayerAnimator(ARENITA_ANIMATIONS);
    const frames: string[] = [];
    for (let i = 0; i < 160; i++) frames.push(a.step(src()).frame);
    expect(frames[0]).toBe('stand');
    expect(frames).toContain('blink');
  });
  it('el bostezo no repite y termina echada; después duerme', () => {
    const a = new PlayerAnimator(ARENITA_ANIMATIONS);
    let v = a.step(src());
    for (let i = 0; i < ANIM.sleepAfter - 2; i++) v = a.step(src());
    expect(v.animation).toBe('yawn');
    expect(v.frame).toBe('loaf');
    a.step(src());
    expect(a.step(src()).animation).toBe('sleep');
  });
  it('moverse reinicia el aburrimiento', () => {
    const a = new PlayerAnimator(ARENITA_ANIMATIONS);
    for (let i = 0; i < ANIM.lieAfter + 5; i++) a.step(src());
    expect(a.animation).toBe('lie');
    a.step(src({ gsp: 1 }));
    expect(a.step(src()).animation).toBe('idle');
  });
  it('flip según facing; en el borde mira hacia el borde', () => {
    const a = new PlayerAnimator(ARENITA_ANIMATIONS);
    expect(a.step(src({ facing: -1 })).flipX).toBe(true);
    expect(a.step(src({ facing: -1, balancing: true, edgeSide: 1 })).flipX).toBe(false);
  });
  it('rota solo al caminar o correr', () => {
    const a = new PlayerAnimator(ARENITA_ANIMATIONS);
    expect(a.step(src({ gsp: 6, visualAngle: 88 })).rotation).toBe(90);
    expect(a.step(src({ gsp: 6, rolling: true, visualAngle: 88 })).rotation).toBe(0);
  });
  it('los overrides pisan la física', () => {
    const a = new PlayerAnimator(ARENITA_ANIMATIONS);
    a.override = 'hurt';
    expect(a.step(src({ gsp: 5 })).frame).toBe('hurt');
  });
});
