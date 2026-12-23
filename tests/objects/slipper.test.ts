import { describe, expect, it } from 'vitest';
import { OBJ } from '../../src/objects/objectConstants';
import { ObjectWorld } from '../../src/objects/ObjectWorld';
import { Slipper } from '../../src/objects/Slipper';
import { LevelBuilder } from '../../src/levels/LevelBuilder';
import { NO_INPUT, PlayerBody } from '../../src/physics/player/PlayerBody';
import { stepPlayer } from '../../src/physics/player/playerPhysics';

const FLOOR = 384;
const S = OBJ.slipper;

describe('pantufla gigante', () => {
  it('quieta no se mueve', () => {
    const s = new Slipper(100, 100 + S.length, FLOOR, 1);
    expect(s.walking).toBe(false);
    for (let i = 0; i < 300; i++) s.step([]);
    expect(s.x).toBe(100);
    expect(s.bounds.y0).toBe(FLOOR - S.height);
  });

  it('camina a pasos de punta a punta y da la vuelta, sin salirse del recorrido', () => {
    const s = new Slipper(100, 500, FLOOR, 1);
    let maxLift = 0;
    let turned = false;
    let lands = 0;
    for (let i = 0; i < 2000; i++) {
      s.step([]);
      maxLift = Math.max(maxLift, s.lift);
      if (s.dir < 0) turned = true;
      if (s.landed) lands++;
      expect(s.x).toBeGreaterThanOrEqual(100);
      expect(s.x + S.length).toBeLessThanOrEqual(500);
    }
    expect(maxLift).toBeCloseTo(S.lift, 0);
    expect(turned).toBe(true);
    expect(lands).toBeGreaterThan(5);
  });

  it('lleva a Arenita parada encima', () => {
    const map = new LevelBuilder(1024, 400).rect(0, FLOOR, 1024, 400).build();
    const objects = new ObjectWorld(map, [{ type: 'slipper', x: 100, y: FLOOR, width: 600, dir: 1, offset: 0 }]);
    const w = { map: objects.map, switchers: [] };
    const s = objects.slippers[0];
    if (!s) throw new Error('sin pantufla');
    const p = new PlayerBody(130, FLOOR - S.height - 40);
    for (let i = 0; i < 40; i++) {
      objects.stepPlatforms([p]);
      objects.focusLeader(p);
      stepPlayer(p, NO_INPUT, w);
    }
    expect(p.grounded).toBe(true);
    const offset = p.x - s.x;
    let rose = false;
    for (let i = 0; i < 300; i++) {
      objects.stepPlatforms([p]);
      objects.focusLeader(p);
      stepPlayer(p, NO_INPUT, w);
      if (p.y + p.heightRadius < FLOOR - S.height - 10) rose = true;
    }
    expect(rose).toBe(true);
    expect(s.x).toBeGreaterThan(200);
    expect(p.x - s.x).toBeCloseTo(offset, 0);
  });
});
