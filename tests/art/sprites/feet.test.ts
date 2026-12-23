import { describe, expect, it } from 'vitest';
import { alaskaSheet, ALASKA_LAYOUT } from '../../../src/art/sprites/alaska';
import { arenitaSheet, ARENITA_LAYOUT } from '../../../src/art/sprites/arenita';
import { bossSheet } from '../../../src/art/sprites/boss';
import { enemiesSheet } from '../../../src/art/sprites/enemies';
import { enemyFeetLift, FOOT_SINK, frameFeet, frontPaw, rasterBottom } from '../../../src/art/sprites/feet';
import { Raster } from '../../../src/art/pixel/Raster';
import { ENEMY } from '../../../src/entities/enemies/enemyConstants';

describe('pies de los sprites', () => {
  it('rasterBottom y frontPaw', () => {
    const r = new Raster(10, 10);
    expect(rasterBottom(r)).toBe(-1);
    expect(frontPaw(r)).toBeNull();
    r.set(2, 3, 1);
    r.set(7, 6, 1);
    r.set(8, 1, 1);
    expect(rasterBottom(r)).toBe(7);
    // Adelante y abajo: gana (7, 6) sobre (8, 1).
    expect(frontPaw(r)).toEqual([7, 6]);
  });

  it('Arenita y Alaska apoyan todos los cuadros de piso (y la bolita) justo en el piso', () => {
    const air = new Set(['jumpUp', 'jumpFall', 'hurt', 'death', 'hang']);
    for (const [sheet, layout] of [[arenitaSheet(), ARENITA_LAYOUT], [alaskaSheet(), ALASKA_LAYOUT]] as const) {
      for (const f of sheet.frames) {
        if (air.has(f.name)) continue;
        expect(rasterBottom(f.raster), `${sheet.key}:${f.name}`).toBe(layout.ground);
      }
    }
  });

  it('los enemigos de piso se dibujan con la base en centro + halfHeight + 1', () => {
    const sheet = enemiesSheet();
    const lift = enemyFeetLift(sheet);
    const feet = frameFeet(sheet);
    for (const [frame, hh] of [['vacuum0', ENEMY.vacuum.halfHeight], ['rat_run0', ENEMY.rat.halfHeight], ['chubby_sit', ENEMY.stray.halfHeight], ['sprinkler_idle', ENEMY.sprinkler.halfHeight]] as const) {
      expect((feet.get(frame) ?? 0) + (lift.get(frame) ?? 0), frame).toBe(hh + 1 + FOOT_SINK);
    }
    // Lo que vuela no se corre.
    expect(lift.has('mosquito0')).toBe(false);
  });

  it('frameFeet mide del origen a la base del dibujo', () => {
    const boss = bossSheet();
    const feet = frameFeet(boss);
    const f = boss.frames.find((x) => x.name === 'jefe_idle');
    expect(f).toBeDefined();
    if (f) expect(feet.get('jefe_idle')).toBe((rasterBottom(f.raster) - boss.originY) / (boss.density ?? 1));
  });
});
