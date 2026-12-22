import { describe, expect, it } from 'vitest';
import { Bridge } from '../../src/objects/Bridge';
import { OBJ } from '../../src/objects/objectConstants';
import { PHYS } from '../../src/physics/constants';
import { PlayerBody } from '../../src/physics/player/PlayerBody';

/** Alguien parado sobre el tablón que cubre x. */
function standingAt(x: number, y: number) {
  const p = new PlayerBody(x, y - 1 - PHYS.standHeightRadius);
  p.grounded = true;
  p.angle = 0;
  return p;
}

describe('puente que cede', () => {
  it('se arma con tablones de 16 px', () => {
    const b = new Bridge(100, 200, 96);
    expect(b.planks).toHaveLength(6);
    expect(b.planks[0]?.bounds.x0).toBe(100);
    expect(b.planks[5]?.bounds.x1).toBe(196);
  });

  it('el tablón pisado cede, lleva al que está arriba, tiembla y se cae; después vuelve', () => {
    const b = new Bridge(0, 200, 96);
    // Ocupa de x=15 a 33: pisa los tablones 0, 1 y 2.
    const p = standingAt(24, 200);
    const startY = p.y;
    let dropped = 0;
    for (let i = 0; i < 10; i++) dropped += b.step([p]);
    const plank = b.planks[1];
    expect(plank?.state).toBe('shaking');
    expect(plank?.sag).toBeGreaterThan(0);
    expect(p.y).toBeGreaterThan(startY);
    expect(b.planks[3]?.sag).toBeGreaterThan(0);
    expect(b.planks[3]?.sag ?? 99).toBeLessThan(plank?.sag ?? 0);
    expect(b.planks[5]?.sag).toBe(0);
    for (let i = 0; i < OBJ.bridge.fallDelay; i++) dropped += b.step([p]);
    expect(dropped).toBe(3);
    expect(b.planks.filter((x) => x.state === 'falling')).toHaveLength(3);
    expect(plank?.state).toBe('falling');
    expect(plank?.solidAt(0, 0, 'down')).toBe(false);
    // Los demás siguen firmes.
    expect(b.planks[4]?.state).toBe('still');
    for (let i = 0; i < OBJ.bridge.fallFrames + OBJ.bridge.respawnFrames + 2; i++) b.step([]);
    expect(plank?.state).toBe('still');
    expect(plank?.bounds.y0).toBe(200);
  });

  it('desde abajo se atraviesa', () => {
    const b = new Bridge(0, 200, 32);
    expect(b.planks[0]?.solidAt(5, 202, 'up')).toBe(false);
    expect(b.planks[0]?.solidAt(5, 202, 'down')).toBe(true);
  });
});
