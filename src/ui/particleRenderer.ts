import Phaser from 'phaser';
import type { AmbientParticles } from '../game/fx/ambientParticles';

/** Delante de los personajes y la decoración de adelante, con la luz de la zona encima. */
export const PARTICLE_DEPTH = 7.5;
/** Las que brillan (luciérnagas, motas al sol) van sobre el tono, para que no las apague. */
const GLOW_DEPTH = 7.8;

/** Dibuja las partículas del ambiente: un punto por partícula y, si brillan, un halo que suma luz. */
export class ParticleRenderer {
  private readonly dots: Phaser.GameObjects.Graphics;
  private readonly halo: Phaser.GameObjects.Graphics | null;

  constructor(
    scene: Phaser.Scene,
    private readonly particles: AmbientParticles,
    private readonly solid: (x: number, y: number) => boolean,
  ) {
    const glow = particles.style.halo > 0;
    this.dots = scene.add.graphics().setDepth(glow ? GLOW_DEPTH : PARTICLE_DEPTH);
    this.halo = glow ? scene.add.graphics().setDepth(GLOW_DEPTH).setBlendMode(Phaser.BlendModes.ADD) : null;
  }

  render(): void {
    this.dots.clear();
    this.halo?.clear();
    for (const m of this.particles.items) {
      const x = Math.round(m.x);
      const y = Math.round(m.y);
      // Flotan en el aire: adentro del suelo no se ven.
      if (this.solid(x, y)) continue;
      this.dots.fillStyle(m.color, m.alpha).fillRect(x, y, m.size, m.size);
      const r = this.particles.style.halo;
      this.halo?.fillStyle(m.color, m.alpha * 0.22).fillCircle(x + 0.5, y + 0.5, r * 0.6).fillStyle(m.color, m.alpha * 0.12).fillCircle(x + 0.5, y + 0.5, r);
    }
  }
}
