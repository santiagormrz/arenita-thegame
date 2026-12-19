/**
 * Acumulador de paso fijo. Se le pasa el delta real de cada frame de render y
 * ejecuta `onStep` las veces necesarias para avanzar la simulación a `hz` exactos.
 *
 * Lógica pura: no depende de Phaser ni del DOM.
 */
export class FixedStepLoop {
  readonly stepMs: number;
  private accumulatorMs = 0;
  private tickCount = 0;
  private lastSteps = 0;

  constructor(
    hz: number,
    private readonly maxStepsPerFrame: number,
    private readonly onStep: (tick: number) => void,
  ) {
    if (hz <= 0) throw new Error('hz debe ser > 0');
    if (maxStepsPerFrame < 1) throw new Error('maxStepsPerFrame debe ser >= 1');
    this.stepMs = 1000 / hz;
  }

  /** Avanza el tiempo real `deltaMs` y devuelve cuántos pasos se simularon. */
  advance(deltaMs: number): number {
    if (!Number.isFinite(deltaMs) || deltaMs < 0) deltaMs = 0;
    this.accumulatorMs += deltaMs;

    let steps = 0;
    // Pequeña tolerancia para que 16.666... ms sumados no pierdan un paso por error de coma flotante.
    const epsilon = 1e-6;
    while (this.accumulatorMs + epsilon >= this.stepMs && steps < this.maxStepsPerFrame) {
      this.accumulatorMs -= this.stepMs;
      this.onStep(this.tickCount);
      this.tickCount++;
      steps++;
    }

    // Si quedamos atrasados (pestaña en segundo plano, tirón), descartamos el tiempo sobrante.
    if (steps === this.maxStepsPerFrame && this.accumulatorMs >= this.stepMs) {
      this.accumulatorMs = 0;
    }
    if (this.accumulatorMs < 0) this.accumulatorMs = 0;

    this.lastSteps = steps;
    return steps;
  }

  /** Fracción [0,1) del próximo paso ya transcurrida (para interpolar el render si hiciera falta). */
  get alpha(): number {
    return this.accumulatorMs / this.stepMs;
  }

  /** Pasos simulados desde el inicio. */
  get ticks(): number {
    return this.tickCount;
  }

  /** Pasos simulados en la última llamada a `advance`. */
  get stepsLastFrame(): number {
    return this.lastSteps;
  }

  reset(): void {
    this.accumulatorMs = 0;
    this.tickCount = 0;
    this.lastSteps = 0;
  }
}
