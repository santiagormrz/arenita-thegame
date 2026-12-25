/** Qué muestra la barra de vida del jefe. Puro. */
import type { BossBase, BossKind } from '../entities/bosses/Boss';

export const BOSS_NAMES: Readonly<Record<BossKind, string>> = {
  harpoonBoat: 'La lancha con arpón',
  mower: 'La cortadora de pasto',
  truck: 'El camión robot',
  bus: 'El colectivo blindado',
  gang: 'El Jefe de la banda',
  plazaVacuum: 'La Aspiradora',
  giantVacuum: 'La Aspiradora gigante',
};

export interface BossHealth {
  name: string;
  /** Golpes que le faltan y golpes en total. */
  hp: number;
  max: number;
}

/** La barra se ve desde que el jefe está listo para pelear hasta que explota; si no, null. */
export function bossHealth(boss: BossBase | null): BossHealth | null {
  if (!boss) return null;
  if (boss.phase !== 'ready' && boss.phase !== 'fight' && boss.phase !== 'defeated') return null;
  return { name: BOSS_NAMES[boss.kind], hp: Math.max(0, boss.hp), max: boss.maxHp };
}
