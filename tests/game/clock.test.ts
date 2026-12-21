import { describe, expect, it } from 'vitest';
import { formatClock } from '../../src/game/clock';

describe('formatClock', () => {
  it('minutos y segundos', () => {
    expect(formatClock(0)).toBe('0:00');
    expect(formatClock(59)).toBe('0:00');
    expect(formatClock(60 * 61)).toBe('1:01');
    expect(formatClock(60 * 599 + 59)).toBe('9:59');
  });
});
