import type { Companion } from './Companion';

/** Animación propia de Alaska que pisa a la de la física, o null si manda la física. */
export function companionOverride(c: Companion): string | null {
  if (c.mode === 'respawn') return 'parachute';
  if (c.mode === 'ball' && c.ballEvent?.phase === 'surprise') return 'surprise';
  if (c.barkTimer > 0 && c.body.grounded && c.body.gsp === 0) return 'bark';
  return null;
}
