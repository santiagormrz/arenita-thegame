import type { CameraBounds } from '../core/camera/ClassicCamera';
import type { BossEvent } from '../entities/bosses/Boss';
import type { BossBase } from '../entities/bosses/Boss';
import { BOSS } from '../entities/bosses/bossConstants';
import { HarpoonBoat } from '../entities/bosses/HarpoonBoat';
import { Mower } from '../entities/bosses/Mower';
import { Truck } from '../entities/bosses/Truck';
import { GangBoss } from '../entities/bosses/GangBoss';
import { Bus } from '../entities/bosses/Bus';
import { PlazaVacuum } from '../entities/bosses/PlazaVacuum';
import { GiantVacuum } from '../entities/bosses/GiantVacuum';
import type { CutsceneId } from './cutscenes';
import { overlaps, touchBox, type Box } from '../objects/geometry';
import type { PlayerBody } from '../physics/player/PlayerBody';

/** Un jefe tal como se coloca en el nivel: la arena (un ancho de pantalla) y quién pelea. */
export type BossSpec =
  /** La lancha: piso de los muelles y superficie del agua del canal. */
  | { kind: 'lancha'; x0: number; x1: number; floor: number; surface: number }
  /** La cortadora: piso del llano de abajo y cuánto sube la pendiente hasta el de arriba. */
  | { kind: 'cortadora'; x0: number; x1: number; floor: number; rise: number }
  /** El camión: tramo recto de ruta con el piso en `floor`. */
  | { kind: 'camion'; x0: number; x1: number; floor: number }
  /** El colectivo: una cuadra plana. */
  | { kind: 'colectivo'; x0: number; x1: number; floor: number }
  /** El Jefe de la banda: techo plano con el tanque de agua en el medio. */
  | { kind: 'tanque'; x0: number; x1: number; floor: number }
  /** La súper aspiradora: la plaza del barrio, plana. */
  | { kind: 'plaza'; x0: number; x1: number; floor: number }
  /** La Aspiradora gigante: el living de la casa, plano. */
  | { kind: 'final'; x0: number; x1: number; floor: number };

/** Con la cortadora y el tanque, cuánto se ve debajo del llano de abajo (px): deja lugar al cuadro de diálogo. */
const ARENA_FLOOR_MARGIN = 64;

/** Hasta qué altura sobre el piso llega la succión (px). */
const SUCTION_HEIGHT = 110;

/** Escenas de entrada y de huida de cada jefe. */
export const BOSS_CUTSCENES: Readonly<Record<BossSpec['kind'], { intro: CutsceneId; outro: CutsceneId }>> = {
  lancha: { intro: 'costaneraBossIntro', outro: 'costaneraBossOutro' },
  cortadora: { intro: 'barrancasBossIntro', outro: 'barrancasBossOutro' },
  camion: { intro: 'tunelBossIntro', outro: 'tunelBossOutro' },
  colectivo: { intro: 'centroBossIntro', outro: 'centroBossOutro' },
  tanque: { intro: 'techosBossIntro', outro: 'techosBossOutro' },
  plaza: { intro: 'vicoerBossIntro', outro: 'vicoerBossOutro' },
  final: { intro: 'casaBossIntro', outro: 'casaBossOutro' },
};

export function createBoss(spec: BossSpec): BossBase {
  switch (spec.kind) {
    case 'lancha':
      return new HarpoonBoat({ x0: spec.x0, x1: spec.x1, floor: spec.floor, surface: spec.surface });
    case 'cortadora':
      return new Mower({ x0: spec.x0, x1: spec.x1, floor: spec.floor, rise: spec.rise });
    case 'camion':
      return new Truck({ x0: spec.x0, x1: spec.x1, floor: spec.floor });
    case 'colectivo':
      return new Bus({ x0: spec.x0, x1: spec.x1, floor: spec.floor });
    case 'tanque':
      return new GangBoss({ x0: spec.x0, x1: spec.x1, floor: spec.floor });
    case 'plaza':
      return new PlazaVacuum({ x0: spec.x0, x1: spec.x1, floor: spec.floor });
    case 'final':
      return new GiantVacuum({ x0: spec.x0, x1: spec.x1, floor: spec.floor });
  }
}

/**
 * - `idle`: todavía no se entró a la arena.
 * - `closing`: la cámara se está acomodando en la arena (ya no se puede volver).
 * - `locked`: la arena está cerrada (entrada, pelea, explosión, huida).
 * - `open`: el jefe se fue; se sigue hacia Santi.
 */
export type ArenaState = 'idle' | 'closing' | 'locked' | 'open';

/** Resultado de que un personaje toque al jefe. */
export interface BossContact {
  /** Le hizo daño (y si con eso lo venció). */
  hit: boolean;
  defeated: boolean;
  /** Si la lastimó: desde qué x. */
  hurtFrom: number | null;
}

/**
 * La pelea contra un jefe: cierra la arena con la cámara, lo hace entrar, resuelve los
 * contactos y, cuando escapa, abre el camino. Lógica pura.
 */
export class BossFight {
  state: ArenaState = 'idle';
  readonly boss: BossBase;
  /** Límite derecho original de la cámara (para devolverlo al terminar). */
  private savedRight: number | null = null;
  private savedLeft: number | null = null;
  private savedBottom: number | null = null;

  constructor(readonly spec: BossSpec) {
    this.boss = createBoss(spec);
  }

  /** Hay un jefe en pantalla (bloquea el evento pelota de Alaska). */
  get active(): boolean {
    return this.state === 'closing' || this.state === 'locked';
  }

  /** Se ganó: el jefe ya no vuelve aunque Arenita pierda una vida. */
  get won(): boolean {
    const p = this.boss.phase;
    return p === 'defeated' || p === 'escape' || p === 'gone';
  }

  /**
   * Cierra la arena cuando Arenita entra: el límite derecho de la cámara pasa a ser el de la
   * arena y el izquierdo avanza solo hasta quedar fijo en el borde de la arena. Devuelve true el paso en que
   * la cámara queda encuadrada (empieza la entrada del jefe).
   */
  updateArena(leaderX: number, camX: number, bounds: CameraBounds): boolean {
    const { x0, x1 } = this.spec;
    if (this.state === 'idle' && leaderX >= x0 + BOSS.wallMargin) {
      this.state = 'closing';
      this.savedLeft = bounds.left;
      this.savedRight = bounds.right;
      bounds.right = x1;
      // La cortadora: la cámara no baja más que el llano, así se ve la pendiente entera. El
      // tanque: igual, así entra El Jefe parado arriba.
      if (this.spec.kind === 'cortadora' || this.spec.kind === 'tanque') {
        this.savedBottom = bounds.bottom;
        bounds.bottom = Math.min(bounds.bottom, this.spec.floor + ARENA_FLOOR_MARGIN);
      }
    }
    if (this.state === 'closing') {
      // El borde izquierdo avanza solo hasta encuadrar la arena (aunque Arenita se quede quieta).
      bounds.left = Math.min(x0, Math.max(bounds.left, camX) + BOSS.cameraPan);
      if (camX >= x0 - 0.5) {
        bounds.left = x0;
        this.state = 'locked';
        this.boss.begin();
        return true;
      }
    }
    return false;
  }

  /** Mantiene a un personaje adentro de la arena mientras está cerrada. */
  confine(p: PlayerBody, bounds: CameraBounds): void {
    if (!this.active) return;
    const lo = bounds.left + BOSS.wallMargin;
    const hi = this.spec.x1 - BOSS.wallMargin;
    if (p.x < lo || p.x > hi) {
      p.x = Math.max(lo, Math.min(hi, p.x));
      if (Math.sign(p.xsp) === Math.sign(p.x - (lo + hi) / 2)) p.xsp = 0;
      if (Math.sign(p.gsp) === Math.sign(p.x - (lo + hi) / 2)) p.gsp = 0;
    }
  }

  /** Es una persecución (la ruta corre): también bloquea el evento pelota. */
  get chasing(): boolean {
    return this.active && this.boss.scroll > 0;
  }

  /** La ruta arrastra hacia atrás a quien está en la arena (en el piso o saltando sobre ella). */
  carry(p: PlayerBody): void {
    const s = this.boss.scroll;
    if (!this.active || s <= 0 || p.dead) return;
    if (p.x < this.spec.x0 || p.x > this.spec.x1) return;
    // En el piso, o en el aire sobre la ruta (saltando conserva la velocidad respecto del piso).
    const onRoad = p.grounded ? Math.abs(p.y + p.heightRadius + 1 - this.spec.floor) <= 3 : p.y < this.spec.floor;
    if (onRoad) p.x -= s;
  }

  /**
   * La succión arrastra hacia el cabezal a quien esté adelante, en el piso o cerca (saltando
   * alto se escapa). Corriendo para el otro lado se le gana.
   */
  pull(p: PlayerBody): void {
    const s = this.boss.suction();
    if (!this.active || !s || p.dead) return;
    const dx = p.x - s.x;
    if (Math.sign(dx) !== s.dir || Math.abs(dx) > s.reach || p.y < s.floor - SUCTION_HEIGHT) return;
    // Más fuerte de cerca.
    const k = 1 - Math.abs(dx) / s.reach;
    p.x -= s.dir * s.speed * (0.5 + k);
  }

  step(target: { x: number; y: number }, bounds: CameraBounds): BossEvent[] {
    const events = this.boss.step({ target });
    if (events.some((e) => e.type === 'escaped')) this.open(bounds);
    return events;
  }

  /** Abre la arena: la cámara vuelve a seguir hacia la derecha (no hacia atrás). */
  private open(bounds: CameraBounds): void {
    this.state = 'open';
    if (this.savedRight !== null) bounds.right = this.savedRight;
    if (this.savedBottom !== null) bounds.bottom = this.savedBottom;
    this.savedRight = null;
    this.savedLeft = null;
    this.savedBottom = null;
  }

  /**
   * Un personaje contra el jefe. Atacando (salto, bolita, spin dash o invencible): pegarle a
   * La Aspiradora le saca vida y rebota; contra la máquina solo rebota. Sin atacar, la máquina
   * lastima (salvo cuando está frenada). Los proyectiles lastiman siempre (salvo invencible).
   */
  touch(p: PlayerBody, attacking: boolean, invincible: boolean): BossContact {
    const out: BossContact = { hit: false, defeated: false, hurtFrom: null };
    const b = this.boss;
    if (!b.engaged || p.dead) return out;
    const tb = touchBox(p);
    const weak = b.weakBox();
    if (weak && attacking && overlaps(tb, weak)) {
      out.hit = b.hit(p.x);
      out.defeated = out.hit && b.hp <= 0;
      bounceOff(p, weak);
      return out;
    }
    for (const h of b.harmBoxes()) {
      if (!overlaps(tb, h.box)) continue;
      if (h.hull && attacking) bounceOff(p, h.box);
      else if (!invincible && !h.safe && out.hurtFrom === null) out.hurtFrom = h.fromX;
    }
    return out;
  }

  /** Perder una vida antes de ganar: el jefe vuelve a esperar y la arena se abre. */
  reset(bounds: CameraBounds): void {
    if (this.won) return;
    if (this.savedLeft !== null) bounds.left = this.savedLeft;
    if (this.savedRight !== null) bounds.right = this.savedRight;
    if (this.savedBottom !== null) bounds.bottom = this.savedBottom;
    this.savedLeft = this.savedRight = this.savedBottom = null;
    this.state = 'idle';
    this.boss.reset();
  }
}

/** Rebote clásico contra el jefe: para atrás y para arriba. */
function bounceOff(p: PlayerBody, target: Box): void {
  const cx = (target.x0 + target.x1) / 2;
  const dir = p.x < cx ? -1 : 1;
  if (p.grounded) {
    p.gsp = dir * Math.max(Math.abs(p.gsp), BOSS.bounceX);
    return;
  }
  p.xsp = dir * Math.max(Math.abs(p.xsp) * 0.5, BOSS.bounceX);
  p.ysp = -BOSS.bounceY;
}
