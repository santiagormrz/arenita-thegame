/** Efectos de sonido: toca los tramos definidos en `sfxDefs.ts` en el bus de efectos. */
import { SFX, type SfxName, type SfxSegment } from './sfxDefs';
import type { Synth } from './synth';

export type { SfxName } from './sfxDefs';

/** El mismo efecto no se repite antes de esto (s): evita que se amontonen (croquetas en fila). */
const MIN_GAP_S = 0.03;

export class Sfx {
  private readonly last = new Map<SfxName, number>();

  constructor(private readonly synth: Synth) {}

  /** `volume`: multiplicador (p. ej. según la fuerza de un rebote). */
  play(name: SfxName, volume = 1): void {
    const ctx = this.synth.ctx;
    if (ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const prev = this.last.get(name);
    if (prev !== undefined && now - prev < MIN_GAP_S) return;
    this.last.set(name, now);
    const segments: readonly SfxSegment[] = SFX[name];
    for (const seg of segments) this.synth.tone(seg.wave, seg.from, seg.to, now + seg.at, seg.dur, seg.volume * volume);
  }
}
