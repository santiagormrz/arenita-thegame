import type { PhysicsInput } from '../../physics/player/PlayerBody';
import type { ActionState } from './actions';

/** Traduce las acciones de un jugador a la entrada que consume la física. */
export function toPhysicsInput(state: ActionState): PhysicsInput {
  return {
    left: state.held('left'),
    right: state.held('right'),
    up: state.held('up'),
    down: state.held('down'),
    jumpHeld: state.held('jump'),
    jumpPressed: state.pressed('jump'),
  };
}
