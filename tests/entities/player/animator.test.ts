import { describe, expect, it } from 'vitest';
import { ALASKA_ANIMATIONS } from '../../../src/art/sprites/alaska';
import { ARENITA_ANIMATIONS } from '../../../src/art/sprites/arenita';
import { ANIM } from '../../../src/entities/player/animConstants';
import {
  frameDuration,
  PlayerAnimator,
  selectAnimation,
  slopeSink,
  smoothRotation,
  targetRotation,
  type AnimSource,
} from '../../../src/entities/player/animator';

function src(over: Partial<AnimSource> = {}): AnimSource {
  return {
    gsp: 0, xsp: 0, ysp: 0, grounded: true, rolling: false, jumping: false, spindashing: false,
    skidding: false, pushing: false, balancing: false, edgeSide: 0, crouching: false,
    lookingUp: false, facing: 1, visualAngle: 0, hurt: false, dead: false, sprung: false, ...over,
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
    expect(selectAnimation(src({ grounded: false, xsp: 3 }), 0)).toBe('walk');
    expect(selectAnimation(src({ grounded: false, rolling: true }), 0)).toBe('ball');
    expect(selectAnimation(src({ skidding: true, gsp: 3 }), 0)).toBe('skid');
    expect(selectAnimation(src({ pushing: true }), 0)).toBe('push');
    expect(selectAnimation(src({ balancing: true }), 0)).toBe('balance');
    expect(selectAnimation(src({ crouching: true }), 0)).toBe('crouch');
    expect(selectAnimation(src({ lookingUp: true }), 0)).toBe('lookUp');
  });
  it('herida, muerta y lanzada por un resorte', () => {
    expect(selectAnimation(src({ grounded: false, hurt: true, rolling: true }), 0)).toBe('hurt');
    expect(selectAnimation(src({ grounded: false, dead: true, hurt: true }), 0)).toBe('death');
    expect(selectAnimation(src({ grounded: false, sprung: true, ysp: -8 }), 0)).toBe('jumpUp');
    expect(selectAnimation(src({ grounded: false, sprung: true, ysp: 3 }), 0)).toBe('jumpFall');
  });
  it('aburrimiento: se echa, bosteza y se duerme', () => {
    expect(selectAnimation(src(), ANIM.lieAfter)).toBe('lie');
    expect(selectAnimation(src(), ANIM.yawnAfter)).toBe('yawn');
    expect(selectAnimation(src(), ANIM.sleepAfter)).toBe('sleep');
  });
  it('todas las animaciones elegibles existen en la hoja', () => {
    for (const n of ['idle', 'walk', 'run', 'sprint', 'ball', 'spindash', 'skid', 'push', 'balance',
      'crouch', 'lookUp', 'lie', 'yawn', 'sleep', 'hurt', 'death', 'celebrate', 'hang', 'ride']) {
      expect(ARENITA_ANIMATIONS[n], n).toBeDefined();
      expect(ALASKA_ANIMATIONS[n], n).toBeDefined();
    }
  });

  it('colgada del cable se agarra con las patas; en la hamaca va sentada', () => {
    const air = { grounded: false, hanging: true };
    expect(selectAnimation(src({ ...air, hangGrip: { x: 0, y: 0 } }), 0)).toBe('hang');
    expect(selectAnimation(src({ ...air, hangGrip: null }), 0)).toBe('ride');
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

describe('salto de gata', () => {
  it('impulso, punto alto y caída según la velocidad vertical, aunque la física la marque rodando', () => {
    const air = { grounded: false, jumping: true, rolling: true };
    expect(selectAnimation(src({ ...air, ysp: -6 }), 0)).toBe('jumpUp');
    expect(selectAnimation(src({ ...air, ysp: 0.5 }), 0)).toBe('jumpApex');
    expect(selectAnimation(src({ ...air, ysp: 4 }), 0)).toBe('jumpFall');
  });
  it('cayendo de un borde usa la caída', () => {
    expect(selectAnimation(src({ grounded: false, ysp: 3 }), 0)).toBe('jumpFall');
  });
});

describe('rotación', () => {
  it('sigue la superficie y queda derecha casi en el piso', () => {
    expect(targetRotation(2)).toBe(0);
    expect(targetRotation(358)).toBe(0);
    expect(targetRotation(22.5)).toBe(22.5);
    expect(targetRotation(90)).toBe(90);
  });
  it('se suaviza por el camino más corto', () => {
    expect(smoothRotation(0, 90)).toBe(45);
    expect(smoothRotation(350, 10)).toBe(0);
    expect(smoothRotation(10, 10.2)).toBe(10.2);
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
    const idle = ARENITA_ANIMATIONS.idle;
    expect(frames[0]).toBe(idle?.frames[0]);
    expect(frames.indexOf(idle?.frames[1] ?? '')).toBe(idle?.durations?.[0]);
  });
  it('el bostezo no repite y termina echada; después duerme', () => {
    const a = new PlayerAnimator(ARENITA_ANIMATIONS);
    let v = a.step(src());
    for (let i = 0; i < ANIM.sleepAfter - 2; i++) v = a.step(src());
    expect(v.animation).toBe('yawn');
    expect(v.frame).toBe(ARENITA_ANIMATIONS.yawn?.frames.at(-1));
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
  it('rota con la superficie (suave) salvo hecha bolita', () => {
    const a = new PlayerAnimator(ARENITA_ANIMATIONS);
    let v = a.step(src({ gsp: 6, visualAngle: 88 }));
    for (let i = 0; i < 20; i++) v = a.step(src({ gsp: 6, visualAngle: 88 }));
    expect(v.rotation).toBeCloseTo(88);
    expect(a.step(src({ gsp: 6, rolling: true, visualAngle: 88 })).rotation).toBe(0);
  });
  it('en el aire se endereza de a poco siguiendo el ángulo visual', () => {
    const a = new PlayerAnimator(ARENITA_ANIMATIONS);
    for (let i = 0; i < 20; i++) a.step(src({ gsp: 8, visualAngle: 90 }));
    const v = a.step(src({ grounded: false, ysp: -8, visualAngle: 80 }));
    expect(v.rotation).toBeGreaterThan(70);
  });
  it('los overrides pisan la física', () => {
    const a = new PlayerAnimator(ARENITA_ANIMATIONS);
    a.override = 'hurt';
    expect(a.step(src({ gsp: 5 })).frame).toBe('hurt');
  });
});

describe('apoyo en pendientes', () => {
  it('en piso plano, paredes y techo no baja nada', () => {
    for (const a of [0, 90, 180, 270, 360]) expect(slopeSink(a, 9)).toBeCloseTo(0);
  });

  it('en una pendiente baja lo que separa el sensor de la punta, igual para los dos lados', () => {
    expect(slopeSink(20, 9)).toBeCloseTo(9 * Math.sin((20 * Math.PI) / 180));
    expect(slopeSink(340, 9)).toBeCloseTo(slopeSink(20, 9));
    // Cerca de una pared se mide desde la pared.
    expect(slopeSink(100, 9)).toBeCloseTo(slopeSink(10, 9));
  });

  it('el animador lo informa solo apoyada', () => {
    const anim = new PlayerAnimator(ARENITA_ANIMATIONS);
    expect(anim.step(src({ visualAngle: 25, widthRadius: 9 })).sink).toBeGreaterThan(3);
    expect(anim.step(src({ visualAngle: 25, widthRadius: 9, grounded: false, ysp: 2 })).sink).toBe(0);
  });
});
