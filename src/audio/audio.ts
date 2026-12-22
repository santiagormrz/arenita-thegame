/**
 * El audio del juego (un solo AudioContext para todas las escenas): sintetizador, música y
 * efectos, con los volúmenes de Opciones. Si el navegador no tiene WebAudio, todo es mudo.
 */
import { services } from '../core/services';
import { VOLUME_STEPS } from '../game/save';
import { MusicPlayer } from './music';
import { Sfx, type SfxName } from './sfx';
import { PAUSE_DUCK, Synth } from './synth';
import type { SongId } from './themes';

export class GameAudio {
  private readonly synth: Synth | null;
  private readonly music: MusicPlayer | null;
  private readonly sfx: Sfx | null;
  private duck = 1;
  private applied = '';

  constructor(ctx: AudioContext | null) {
    this.synth = ctx ? new Synth(ctx) : null;
    this.music = this.synth ? new MusicPlayer(this.synth) : null;
    this.sfx = this.synth ? new Sfx(this.synth) : null;
    // El navegador arranca el audio suspendido hasta que el jugador aprieta algo.
    const resume = (): void => void ctx?.resume().catch(() => undefined);
    window.addEventListener('keydown', resume);
    window.addEventListener('pointerdown', resume);
    window.addEventListener('gamepadconnected', resume);
    this.applyVolumes();
  }

  play(name: SfxName, volume = 1): void {
    this.applyVolumes();
    this.sfx?.play(name, volume);
  }

  /** El tema que tiene que sonar (null = silencio); si ya suena, no hace nada. */
  song(id: SongId | null): void {
    this.applyVolumes();
    this.music?.play(id);
  }

  get songEnded(): boolean {
    return this.music?.ended ?? true;
  }

  /** Baja la música (pausa) o la vuelve a su volumen. */
  setDucked(ducked: boolean): void {
    this.duck = ducked ? PAUSE_DUCK : 1;
    this.applyVolumes();
  }

  /** Aplica los volúmenes de Opciones (solo si cambiaron). */
  applyVolumes(): void {
    if (!this.synth) return;
    const o = services().profile.data.options;
    const key = `${o.music}/${o.sfx}/${this.duck}`;
    if (key === this.applied) return;
    this.applied = key;
    this.synth.setVolumes((o.music / VOLUME_STEPS) * this.duck, o.sfx / VOLUME_STEPS);
  }
}

let instance: GameAudio | null = null;

/** El audio compartido; se crea la primera vez con el contexto de Phaser (o sin sonido). */
export function gameAudio(ctx: AudioContext | null): GameAudio {
  instance ??= new GameAudio(ctx);
  return instance;
}
