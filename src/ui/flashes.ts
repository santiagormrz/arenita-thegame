import { services } from '../core/services';

/** La opción "reducir destellos": los titileos rápidos pasan a ser una transparencia fija. */
export function reduceFlashes(): boolean {
  return services().profile.data.options.reduceFlashes;
}

/** Transparencia con la que se ve algo "titilando" cuando los destellos están reducidos. */
export const STEADY_ALPHA = 0.55;
