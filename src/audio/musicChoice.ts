/** Qué tema suena según el estado del juego (puro). */
import type { BossPhase } from '../entities/bosses/Boss';
import { zoneSong, type SongId } from './themes';

export interface MusicState {
  zone: string;
  gameOver: boolean;
  /** Llegó a Santi (o la escena de fin de zona). */
  arrived: boolean;
  /** La arena del jefe está cerrada; y en qué etapa está el jefe. */
  bossActive: boolean;
  bossPhase: BossPhase | null;
  /** El jefe final tiene su propio tema. */
  finalBoss?: boolean;
  /** Frames de invencibilidad que le quedan a Arenita. */
  invincible: number;
}

export function chooseSong(s: MusicState): SongId | null {
  if (s.gameOver) return 'gameOver';
  if (s.arrived) return 'actClear';
  // Al explotar y escaparse el jefe, silencio; cuando se va, vuelve el tema de la zona.
  if (s.bossActive && (s.bossPhase === 'defeated' || s.bossPhase === 'escape' || s.bossPhase === 'gone')) return null;
  if (s.invincible > 0) return 'invincible';
  if (s.bossActive) return s.finalBoss ? 'finalBoss' : 'boss';
  return zoneSong(s.zone);
}
