import type { PhysicsInput, PlayerBody } from '../../physics/player/PlayerBody';
import { COMPANION } from './companionConstants';
import type { HistoryEntry } from './InputHistory';

/** Estado propio de la IA de seguimiento entre pasos. */
export interface FollowState {
  /** Frames que le quedan manteniendo un salto que empezó por su cuenta. */
  jumpHold: number;
  /** Espera hasta poder volver a saltar porque Arenita está más arriba. */
  highJumpCooldown: number;
}

export function newFollowState(): FollowState {
  return { jumpHold: 0, highJumpCooldown: 0 };
}

/**
 * Entrada de Alaska para este paso: repite lo que hizo Arenita hace `followDelay` pasos,
 * corrigiendo la dirección si quedó lejos y saltando paredes o hacia donde está Arenita.
 */
export function followInput(alaska: PlayerBody, delayed: HistoryEntry, state: FollowState): PhysicsInput {
  const input: PhysicsInput = { ...delayed.input };
  const dx = delayed.x - alaska.x;

  if (Math.abs(dx) > COMPANION.followDeadZone) {
    input.left = dx < 0;
    input.right = dx > 0;
  }

  if (state.highJumpCooldown > 0) state.highJumpCooldown--;
  if (state.jumpHold > 0) {
    state.jumpHold--;
    input.jumpHeld = true;
  }

  if (alaska.grounded && !alaska.spindashing) {
    const blocked = alaska.pushing && Math.abs(dx) > COMPANION.followDeadZone;
    const leaderAbove = delayed.y < alaska.y - COMPANION.jumpIfLeaderAbove && state.highJumpCooldown === 0;
    if (blocked || leaderAbove) {
      input.jumpPressed = true;
      input.jumpHeld = true;
      input.down = false;
      state.jumpHold = COMPANION.aiJumpHold;
      if (leaderAbove) state.highJumpCooldown = COMPANION.highJumpCooldown;
    }
  }
  return input;
}
