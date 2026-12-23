import { describe, expect, it } from 'vitest';
import { BALLOON } from '../../../src/game/special/balloonConstants';
import { buildCourse, seededRandom } from '../../../src/game/special/balloonCourse';
import { BalloonStage, type BalloonEvent, type BalloonInput } from '../../../src/game/special/BalloonStage';
import { hasTrueEnding, rewardOvillo, specialStageFor } from '../../../src/game/special/entry';

const idle: BalloonInput = { x: 0, lift: false, sink: false };

/** Un piloto simple: va hacia la próxima croqueta y se corre de los obstáculos que tiene adelante. */
function pilot(s: BalloonStage): BalloonInput {
  const b = s.box;
  let target: { x: number; y: number } | null = null;
  s.course.croquetas.forEach((c, i) => {
    if (s.taken[i] || c.x < b.x0 - 4) return;
    if (!target || c.x < target.x) target = c;
  });
  const mid = (BALLOON.bottom - BALLOON.top) / 2;
  let ty = target ? (target as { y: number }).y - mid : BALLOON.startY;
  // Si a esa altura chocaría algo que viene, pasa por arriba o por abajo (lo que quede más cerca).
  const margin = 10;
  for (const h of s.hazards) {
    const hb = s.hazardBox(h);
    const ahead = hb.x0 - b.x1;
    const reach = h.kind === 'bird' ? 260 : 170;
    if (ahead < -(b.x1 - b.x0) - (hb.x1 - hb.x0) || ahead > reach) continue;
    // Los pájaros ondulan: se cuenta todo lo que suben y bajan.
    const wave = h.kind === 'bird' ? BALLOON.bird.wave : 0;
    const y0 = (h.kind === 'bird' ? h.y0 - BALLOON.bird.halfHeight : hb.y0) - wave;
    const y1 = (h.kind === 'bird' ? h.y0 + BALLOON.bird.halfHeight : hb.y1) + wave;
    const over = y0 - margin - BALLOON.bottom;
    const under = y1 + margin + BALLOON.top;
    if (ty + BALLOON.bottom > y0 - margin && ty - BALLOON.top < y1 + margin) {
      const canOver = over >= BALLOON.minY;
      const canUnder = under <= BALLOON.maxY;
      ty = canOver && (!canUnder || Math.abs(over - s.y) < Math.abs(under - s.y)) ? over : canUnder ? under : ty;
    }
  }
  const dy = ty - s.y;
  return { x: s.x - s.scroll < 150 ? 1 : s.x - s.scroll > 190 ? -1 : 0, lift: dy < -2 || (dy < 6 && s.vy > 0.6), sink: dy > 4 && s.vy < 1.4 };
}

function run(index: number, input: (s: BalloonStage) => BalloonInput): { stage: BalloonStage; events: BalloonEvent[] } {
  const stage = new BalloonStage(index);
  const events: BalloonEvent[] = [];
  for (let f = 0; f < 6000 && !stage.done; f++) events.push(...stage.step(input(stage)));
  return { stage, events };
}

describe('recorridos del globo', () => {
  it('siempre salen iguales y cada uno es distinto', () => {
    expect(buildCourse(2)).toEqual(buildCourse(2));
    expect(buildCourse(2).croquetas).not.toEqual(buildCourse(3).croquetas);
    const r = seededRandom(5);
    expect(r()).toBeGreaterThanOrEqual(0);
  });

  it('cada ovillo pide más y tiene más obstáculos, y todo queda dentro del cielo', () => {
    let prevRatio = 0;
    for (let i = 0; i < BALLOON.ovillos; i++) {
      const c = buildCourse(i);
      expect(c.croquetas.length).toBeGreaterThan(100);
      const ratio = c.quota / c.croquetas.length;
      expect(ratio).toBeGreaterThan(prevRatio);
      prevRatio = ratio;
      for (const k of c.croquetas) {
        expect(k.y).toBeGreaterThanOrEqual(BALLOON.minY);
        expect(k.y).toBeLessThanOrEqual(BALLOON.maxY);
        expect(k.x).toBeLessThan(BALLOON.courseLength);
      }
    }
    expect(buildCourse(6).hazards.length).toBeGreaterThan(buildCourse(0).hazards.length);
  });

  it('a todo obstáculo se lo puede pasar por arriba o por abajo', () => {
    for (let i = 0; i < BALLOON.ovillos; i++)
      for (const h of buildCourse(i).hazards) {
        const s = h.kind === 'bird' ? BALLOON.bird : BALLOON.cloud;
        const reach = s.halfHeight + (h.kind === 'bird' ? BALLOON.bird.wave : 0);
        const over = h.y - reach - BALLOON.bottom >= BALLOON.minY;
        const under = h.y + reach + BALLOON.top <= BALLOON.maxY;
        expect(over || under).toBe(true);
      }
  });
});

describe('BalloonStage', () => {
  it('sin tocar nada baja hasta abajo y pierde', () => {
    const { stage, events } = run(0, () => idle);
    expect(stage.y).toBeGreaterThan(BALLOON.maxY - 10);
    expect(stage.phase).toBe('lost');
    expect(events.some((e) => e.type === 'lost')).toBe(true);
    expect(stage.done).toBe(true);
  });

  it('el quemador sube y los costados mueven el globo sin salirse de la pantalla', () => {
    const s = new BalloonStage(0);
    for (let f = 0; f < BALLOON.introFrames; f++) s.step(idle);
    for (let f = 0; f < 200; f++) s.step({ x: 1, lift: true, sink: false });
    expect(s.y).toBe(BALLOON.minY);
    expect(s.x - s.scroll).toBeCloseTo(BALLOON.maxScreenX, 0);
    for (let f = 0; f < 300; f++) s.step({ x: -1, lift: false, sink: true });
    expect(s.y).toBe(BALLOON.maxY);
    expect(s.x - s.scroll).toBeCloseTo(BALLOON.minScreenX, 0);
  });

  it('chocar un obstáculo hace perder croquetas y da un rato de invulnerable', () => {
    const s = new BalloonStage(0);
    s.phase = 'fly';
    s.croquetas = 15;
    const h = s.hazards[0];
    if (!h) throw new Error('sin obstáculos');
    s.scroll = h.x - 200;
    s.x = h.x;
    s.y = h.y;
    const ev = s.step(idle);
    expect(ev).toContainEqual(expect.objectContaining({ type: 'hurt', lost: 10 }));
    expect(s.croquetas).toBeLessThan(15);
    expect(s.hurt).toBeGreaterThan(0);
    s.x = h.x;
    s.y = h.y;
    expect(s.step(idle).some((e) => e.type === 'hurt')).toBe(false);
  });

  it.each([0, 1, 2, 3, 4, 5, 6])('un piloto atento gana el ovillo %i', (i) => {
    const { stage, events } = run(i, pilot);
    expect(stage.croquetas).toBeGreaterThanOrEqual(stage.quota);
    expect(events.some((e) => e.type === 'quota')).toBe(true);
    expect(events.map((e) => e.type)).toContain('ovillo');
    expect(stage.phase).toBe('won');
    expect(stage.ovilloPos).not.toBeNull();
  });
});

describe('entrada a la etapa especial', () => {
  it('pide 50 croquetas y que falten ovillos; ganar da un continue', () => {
    expect(specialStageFor(49, 0)).toBeNull();
    expect(specialStageFor(50, 0)).toBe(0);
    expect(specialStageFor(80, 3)).toBe(3);
    expect(specialStageFor(80, 7)).toBeNull();
    expect(rewardOvillo({ score: 10, lives: 2, continues: 1 })).toEqual({ score: 10, lives: 2, continues: 2 });
    expect(hasTrueEnding(6)).toBe(false);
    expect(hasTrueEnding(7)).toBe(true);
  });
});
