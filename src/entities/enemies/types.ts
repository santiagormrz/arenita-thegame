import type { Box } from '../../objects/geometry';
import type { CollisionMap } from '../../physics/collision/types';

export type EnemyKind = 'vacuum' | 'mosquito' | 'fish' | 'pigeon' | 'rat' | 'cicada' | 'roach' | 'bag' | 'skinny' | 'chubby' | 'thrower' | 'sprinkler';

/** Onda que marea (chirrido de la chicharra): círculo en (x, y). */
export interface Shockwave {
  x: number;
  y: number;
  radius: number;
}

/** Enemigo tal como se coloca en el nivel (en la Fase 7 vendrá de Tiled). (x, y) es su centro. */
export interface EnemySpec {
  kind: EnemyKind;
  x: number;
  y: number;
}

/** Algo que tira un enemigo (la lata del Tirador): lastima al tocarlo, no se puede romper. */
export interface Missile {
  x: number;
  y: number;
  vx: number;
  vy: number;
  /** Qué es (para el dibujo). Sin dato: lata. */
  look?: 'can' | 'drop';
}

/** Lo que un enemigo sabe del mundo en cada paso. */
export interface EnemyContext {
  /** Terreno (sin objetos). */
  map: CollisionMap;
  /** Arenita (a quién persigue o ataca). */
  target: { x: number; y: number };
}

/** Un enemigo. Datos puros más su comportamiento. */
export interface Enemy {
  readonly kind: EnemyKind;
  readonly spec: EnemySpec;
  x: number;
  y: number;
  facing: 1 | -1;
  alive: boolean;
  /** Se fue de la pantalla (paloma) o está escondido (pescado): no choca. */
  readonly present: boolean;
  /** Frames que le quedan aturdido por el ladrido de Alaska (quieto e inofensivo). */
  stun: number;
  /** Estado para el dibujo (nombre de animación). */
  readonly pose: string;
  hitbox(): Box;
  /** Giro para el dibujo (grados, horario): las cucarachas en paredes y techos. */
  readonly angle?: number;
  /** Onda que marea, si la está largando. */
  shockwave?(): Shockwave | null;
  /** Lo que tiró y sigue en el aire. */
  missiles?(): readonly Missile[];
  step(ctx: EnemyContext): void;
}
