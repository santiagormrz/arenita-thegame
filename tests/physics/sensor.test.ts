import { describe, expect, it } from 'vitest';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { castSensor, senseDistance } from '../../src/physics/collision/sensor';
import { Layer } from '../../src/physics/collision/types';

/** Mapa 256×256: piso en y=160, pared en x>=200, techo hasta y=32, rampa 45° entre x 40..104. */
function testMap() {
  return new LevelBuilder(256, 256)
    .rect(0, 160, 256, 256)
    .rect(200, 0, 256, 256)
    .rect(0, 0, 256, 32)
    .fill(40, 96, 104, 160, (x, y) => y > 160 - (x - 40))
    .rect(120, 100, 160, 104, 'top')
    .rect(170, 60, 180, 160, 'B')
    .build();
}

describe('sensores', () => {
  const map = testMap();

  it('piso: distancia 0 apoyada, positiva arriba, negativa adentro', () => {
    expect(senseDistance(map, 150, 159, 'down', Layer.A)).toBe(0);
    expect(senseDistance(map, 150, 150, 'down', Layer.A)).toBe(9);
    expect(senseDistance(map, 150, 163, 'down', Layer.A)).toBe(-4);
  });

  it('cruza límites de tiles (extensión y regresión)', () => {
    expect(senseDistance(map, 150, 140, 'down', Layer.A)).toBe(19);
    expect(senseDistance(map, 150, 180, 'down', Layer.A)).toBe(-21);
  });

  it('fuera de rango devuelve null', () => {
    expect(senseDistance(map, 150, 60, 'down', Layer.A)).toBeNull();
  });

  it('pared, techo', () => {
    expect(senseDistance(map, 190, 140, 'right', Layer.A)).toBe(9);
    expect(senseDistance(map, 150, 40, 'up', Layer.A)).toBe(8);
  });

  it('ángulos cardinales en superficies planas', () => {
    expect(castSensor(map, 150, 159, 'down', Layer.A)?.angle).toBe(0);
    expect(castSensor(map, 199, 120, 'right', Layer.A)?.angle).toBe(90);
    expect(castSensor(map, 150, 32, 'up', Layer.A)?.angle).toBe(180);
  });

  it('rampa de 45° subiendo a la derecha', () => {
    const hit = castSensor(map, 72, 120, 'down', Layer.A);
    expect(hit).not.toBeNull();
    expect(hit?.angle).toBeCloseTo(45, 0);
  });

  it('plataforma atravesable: sólida solo hacia abajo', () => {
    expect(senseDistance(map, 140, 95, 'down', Layer.A)).toBe(4);
    expect(map.isSolid(140, 101, Layer.A, 'down')).toBe(true);
    expect(map.isSolid(140, 101, Layer.A, 'up')).toBe(false);
    expect(map.isSolid(140, 101, Layer.B, 'right')).toBe(false);
    // Desde abajo, un sensor hacia arriba la atraviesa y encuentra el techo (y < 32).
    expect(senseDistance(map, 140, 110, 'up', Layer.A, 128)).toBe(78);
  });

  it('capas: la pared en B no existe para la capa A', () => {
    expect(senseDistance(map, 165, 100, 'right', Layer.A)).toBeNull(); // pared A a 35 px: fuera de rango
    expect(senseDistance(map, 165, 100, 'right', Layer.A, 64)).toBe(34);
    expect(senseDistance(map, 165, 100, 'right', Layer.B)).toBe(4);
  });

  it('fuera del mapa: los costados son pared', () => {
    expect(map.isSolid(-1, 100, Layer.A, 'left')).toBe(true);
    expect(map.isSolid(100, -5, Layer.A, 'up')).toBe(false);
  });
});

describe('normalAngle', () => {
  it('estima el ángulo de piso, pared y techo', async () => {
    const { normalAngle } = await import('../../src/physics/collision/sensor');
    const map = new LevelBuilder(64, 64).rect(0, 32, 64, 64).build();
    expect(normalAngle(map, 30, 32, Layer.A, 'down')).toBeCloseTo(0, 5);
    const wall = new LevelBuilder(64, 64).rect(32, 0, 64, 64).build();
    expect(normalAngle(wall, 32, 30, Layer.A, 'right')).toBeCloseTo(90, 5);
    const ceil = new LevelBuilder(64, 64).rect(0, 0, 64, 32).build();
    expect(normalAngle(ceil, 30, 31, Layer.A, 'up')).toBeCloseTo(180, 5);
  });
});
