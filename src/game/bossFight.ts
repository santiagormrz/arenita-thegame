import type { CameraBounds } from '../core/camera/ClassicCamera';
import type { BossEvent } from '../entities/bosses/Boss';
import { BOSS } from '../entities/bosses/bossConstants';
import { HarpoonBoat } from '../entities/bosses/HarpoonBoat';
import { overlaps, touchBox, type Box } from '../objects/geometry';
import type { PlayerBody } from '../physics/player/PlayerBody';

/** Un jefe tal como se coloca en el nivel: la arena (un ancho de pantalla) y quién pelea. */
export interface BossSpec {
  kind: 'lancha';
  x0: number;
  x1: number;
  /** Piso de la arena (muelles). */
  floor: number;
  /** Superficie del agua (si hay). */
  surface: number;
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
  readonly boss: HarpoonBoat;
  /** Límite derecho original de la cámara (para devolverlo al terminar). */
  private savedRight: number | null = null;
  private savedLeft: number | null = null;

  constructor(readonly spec: BossSpec) {
    this.boss = new HarpoonBoat({ x0: spec.x0, x1: spec.x1, floor: spec.floor, surface: spec.surface });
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

  step(target: { x: number; y: number }, bounds: CameraBounds): BossEvent[] {
    const events = this.boss.step({ target });
    if (events.some((e) => e.type === 'escaped')) this.open(bounds);
    return events;
  }

  /** Abre la arena: la cámara vuelve a seguir hacia la derecha (no hacia atrás). */
  private open(bounds: CameraBounds): void {
    this.state = 'open';
    if (this.savedRight !== null) bounds.right = this.savedRight;
    this.savedRight = null;
    this.savedLeft = null;
  }

  /**
   * Un personaje contra el jefe. Atacando (salto, bolita, spin dash o invencible): pegarle a
   * La Aspiradora le saca vida y rebota; contra el casco solo rebota. Sin atacar, el casco
   * lastima. El arpón en vuelo lastima siempre (salvo invencible).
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
    const [hull, ...shots] = b.harmBoxes();
    if (hull && overlaps(tb, hull)) {
      if (attacking) bounceOff(p, hull);
      else if (!invincible) out.hurtFrom = b.x;
    }
    if (!invincible && out.hurtFrom === null) {
      for (const s of shots) if (overlaps(tb, s)) out.hurtFrom = b.harpoon === 'fly' ? b.hx - b.hdir * 8 : b.x;
    }
    return out;
  }

  /** Perder una vida antes de ganar: el jefe vuelve a esperar y la arena se abre. */
  reset(bounds: CameraBounds): void {
    if (this.won) return;
    if (this.savedLeft !== null) bounds.left = this.savedLeft;
    if (this.savedRight !== null) bounds.right = this.savedRight;
    this.savedLeft = this.savedRight = null;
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
