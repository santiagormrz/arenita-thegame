import type { Box } from '../../objects/geometry';
import { BOSS } from './bossConstants';

/**
 * Etapas de un jefe:
 * - `waiting`: todavía no llegaron a la arena.
 * - `intro`: entra a escena (escena de entrada); no choca.
 * - `ready`: quieto esperando que termine el diálogo.
 * - `fight`: pelea.
 * - `defeated`: explota; no choca.
 * - `escape`: se va volando; no choca.
 * - `gone`: terminó.
 */
export type BossPhase = 'waiting' | 'intro' | 'ready' | 'fight' | 'defeated' | 'escape' | 'gone';

export type BossKind = 'harpoonBoat' | 'mower' | 'truck' | 'bus' | 'gang' | 'plazaVacuum' | 'giantVacuum';

/**
 * Algo del jefe que lastima. `hull` es el cuerpo de la máquina: atacando se rebota contra él (no
 * le saca vida); `safe` = en este momento no lastima (por ejemplo, la cortadora frenada).
 */
export interface HarmBox {
  box: Box;
  /** Desde qué x lastima (para salir despedida hacia el otro lado). */
  fromX: number;
  hull?: boolean;
  safe?: boolean;
}

/** Succión: arrastra hacia (x) a quien esté del lado `dir` a menos de `reach` px, a `speed` px/frame. */
export interface Suction {
  x: number;
  floor: number;
  dir: 1 | -1;
  reach: number;
  speed: number;
}

/** Lo que pasa en un paso del jefe (para sonido y efectos). */
export type BossEvent =
  | { type: 'fire'; x: number; y: number }
  | { type: 'stuck'; x: number; y: number }
  | { type: 'blast'; x: number; y: number }
  /** Terminó de entrar: puede arrancar el diálogo. */
  | { type: 'arrived' }
  /** Se escapó del todo: se abre la arena. */
  | { type: 'escaped' };

/** Lo que el jefe sabe del mundo en cada paso. */
export interface BossContext {
  /** Arenita (a quién apunta). */
  target: { x: number; y: number };
}

/** Lo común de los jefes: vida, invulnerabilidad tras un golpe, etapas, explosión y huida. */
export abstract class BossBase {
  phase: BossPhase = 'waiting';
  hp: number = this.maxHp;
  /** Frames que le quedan sin poder recibir golpes (titila). */
  invulnerable = 0;
  /** Frames en la etapa actual. */
  phaseTime = 0;
  /** Frames de vida (animaciones). */
  t = 0;
  x = 0;
  y = 0;
  facing: 1 | -1 = -1;

  constructor(readonly kind: BossKind) {}

  /** Golpes para vencerlo (para la barra de vida). */
  get maxHp(): number {
    return BOSS.hp;
  }

  /** 0 con la vida llena, 1 con un golpe de vida: los patrones se aceleran con esto. */
  get rage(): number {
    return Math.min(1, Math.max(0, (this.maxHp - this.hp) / (this.maxHp - 1)));
  }

  /** Choca con los personajes (pega o recibe golpes). */
  get engaged(): boolean {
    return this.phase === 'fight';
  }

  /** Está en la pantalla (para dibujarlo). */
  get visible(): boolean {
    return this.phase !== 'waiting' && this.phase !== 'gone';
  }

  /** Mientras está, Alaska no se distrae con la pelota. */
  get active(): boolean {
    return this.phase !== 'waiting' && this.phase !== 'gone';
  }

  /** Persecución: cuánto arrastra la ruta hacia la izquierda a quien la pisa (px/frame). */
  get scroll(): number {
    return 0;
  }

  /** Persecución: lo que avanzó la ruta (para mover el fondo y las rayas). */
  get travelled(): number {
    return 0;
  }

  /** Si está aspirando: hacia dónde arrastra. */
  suction(): Suction | null {
    return null;
  }

  /** Mezcla entre el valor inicial y el de la vida al mínimo. */
  protected scaled(start: number, end: number): number {
    return start + (end - start) * this.rage;
  }

  protected setPhase(p: BossPhase): void {
    this.phase = p;
    this.phaseTime = 0;
  }

  /** Arranca la entrada. */
  begin(): void {
    if (this.phase === 'waiting') this.setPhase('intro');
  }

  /** Terminó el diálogo de entrada: a pelear. */
  fight(): void {
    if (this.phase === 'ready' || this.phase === 'intro') {
      this.onFight();
      this.setPhase('fight');
    }
  }

  /** Recibe un golpe. Devuelve si le hizo daño (no si estaba invulnerable). */
  hit(fromX: number): boolean {
    if (!this.engaged || this.invulnerable > 0 || this.hp <= 0) return false;
    this.hp--;
    this.invulnerable = BOSS.invulnerableFrames;
    if (this.hp <= 0) {
      this.onDefeat();
      this.setPhase('defeated');
    } else this.onHit(fromX);
    return true;
  }

  step(ctx: BossContext): BossEvent[] {
    const out: BossEvent[] = [];
    if (this.phase === 'waiting' || this.phase === 'gone') return out;
    this.t++;
    this.phaseTime++;
    if (this.invulnerable > 0) this.invulnerable--;
    switch (this.phase) {
      case 'intro':
        if (this.stepIntro()) {
          this.setPhase('ready');
          out.push({ type: 'arrived' });
        }
        break;
      case 'ready':
        this.idle();
        break;
      case 'fight':
        this.act(ctx, out);
        break;
      case 'defeated':
        this.stepDefeated(out);
        if (this.phaseTime % BOSS.blastEvery === 0) out.push({ type: 'blast', ...this.blastPoint() });
        if (this.phaseTime >= BOSS.defeatFrames) this.setPhase('escape');
        break;
      case 'escape':
        this.stepEscape();
        if (this.phaseTime >= BOSS.escapeFrames) {
          this.setPhase('gone');
          out.push({ type: 'escaped' });
        }
        break;
    }
    return out;
  }

  /** La parte que se puede golpear (null = ninguna ahora). */
  abstract weakBox(): Box | null;
  /** Lo que lastima a quien lo toca (casco, proyectiles). */
  abstract harmBoxes(): HarmBox[];
  /** Centro de La Aspiradora (donde se le pega): para efectos y puntos. */
  abstract get pilotX(): number;
  abstract get pilotY(): number;
  /** Vuelve todo a como estaba antes de la pelea. */
  abstract reset(): void;
  /** Avanza la entrada; devuelve true cuando llegó a su lugar. */
  protected abstract stepIntro(): boolean;
  protected abstract idle(): void;
  protected abstract act(ctx: BossContext, out: BossEvent[]): void;
  protected abstract stepDefeated(out: BossEvent[]): void;
  protected abstract stepEscape(): void;
  protected abstract blastPoint(): { x: number; y: number };
  protected onFight(): void {}
  protected onHit(_fromX: number): void {}
  protected onDefeat(): void {}

  /** Lo común de reiniciar. */
  protected resetBase(): void {
    this.phase = 'waiting';
    this.phaseTime = 0;
    this.hp = this.maxHp;
    this.invulnerable = 0;
    this.t = 0;
  }
}
