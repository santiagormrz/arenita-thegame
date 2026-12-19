import { describe, expect, it } from 'vitest';
import { ClassicCamera, type CameraTarget } from '../../src/core/camera/ClassicCamera';
import { CAMERA } from '../../src/physics/constants';

const bounds = { left: 0, top: 0, right: 4000, bottom: 2000 };
const target = (over: Partial<CameraTarget> = {}): CameraTarget => ({
  x: 1000,
  y: 1000,
  xsp: 0,
  gsp: 0,
  grounded: true,
  lookingUp: false,
  crouching: false,
  ...over,
});

describe('ClassicCamera', () => {
  it('snapTo centra y respeta los límites', () => {
    const cam = new ClassicCamera(424, 240, bounds);
    cam.snapTo(target());
    expect(cam.x).toBe(1000 - 212);
    expect(cam.y).toBe(1000 - CAMERA.focalY);
    cam.snapTo(target({ x: 10, y: 10 }));
    expect(cam.x).toBe(0);
    expect(cam.y).toBe(0);
  });

  it('no se mueve dentro de la ventana horizontal', () => {
    const cam = new ClassicCamera(424, 240, bounds);
    cam.snapTo(target());
    const x0 = cam.x;
    cam.update(target({ x: 1000 - 10 }));
    expect(cam.x).toBe(x0);
  });

  it('sigue al personaje sin superar la velocidad máxima de scroll', () => {
    const cam = new ClassicCamera(424, 240, bounds);
    cam.snapTo(target());
    const x0 = cam.x;
    cam.update(target({ x: 1100 }));
    expect(cam.x - x0).toBe(CAMERA.maxScrollSpeed);
  });

  it('look-ahead: a alta velocidad el personaje queda corrido hacia atrás', () => {
    const cam = new ClassicCamera(424, 240, bounds);
    cam.snapTo(target());
    let x = 1000;
    for (let i = 0; i < 120; i++) {
      x += 8;
      cam.update(target({ x, gsp: 8 }));
    }
    expect(cam.lookahead).toBe(CAMERA.lookaheadMax);
    expect(x - cam.x).toBeLessThanOrEqual(212 - CAMERA.lookaheadMax + 1);
  });

  it('lag del spin dash congela el horizontal', () => {
    const cam = new ClassicCamera(424, 240, bounds);
    cam.snapTo(target());
    const x0 = cam.x;
    cam.lag(3);
    for (let i = 0; i < 3; i++) cam.update(target({ x: 1100 }));
    expect(cam.x).toBe(x0);
    cam.update(target({ x: 1100 }));
    expect(cam.x).toBeGreaterThan(x0);
  });

  it('en el aire tolera la ventana vertical', () => {
    const cam = new ClassicCamera(424, 240, bounds);
    cam.snapTo(target());
    const y0 = cam.y;
    cam.update(target({ y: 1000 - CAMERA.airWindow + 1, grounded: false }));
    expect(cam.y).toBe(y0);
    cam.update(target({ y: 1000 - CAMERA.airWindow - 10, grounded: false }));
    expect(cam.y).toBe(y0 - 10);
  });

  it('mirar arriba desplaza la vista tras la demora', () => {
    const cam = new ClassicCamera(424, 240, bounds);
    cam.snapTo(target());
    for (let i = 0; i < CAMERA.lookDelayFrames - 1; i++) cam.update(target({ lookingUp: true }));
    expect(cam.lookShift).toBe(0);
    for (let i = 0; i < 200; i++) cam.update(target({ lookingUp: true }));
    expect(cam.lookShift).toBe(-CAMERA.lookUpMax);
    for (let i = 0; i < 200; i++) cam.update(target());
    expect(cam.lookShift).toBe(0);
  });
});
