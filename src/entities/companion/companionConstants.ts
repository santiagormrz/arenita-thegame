/** Constantes de la IA de Alaska (frames de 1/60 s y px). Ajustables sin tocar la lógica. */
export const COMPANION = {
  /** Retraso con que Alaska repite las entradas de Arenita. */
  followDelay: 16,
  /** Si la posición retrasada de Arenita está más lejos que esto en x, Alaska camina hacia ella. */
  followDeadZone: 26,
  /** Más lejos que esto (px) de Arenita, Alaska acelera para alcanzarla. */
  catchUpDistance: 96,
  /** Aceleración extra al alcanzarla (px/frame²) y velocidad máxima de alcance (px/frame). */
  catchUpAccel: 0.125,
  catchUpMaxSpeed: 9,
  /** Si Arenita está más arriba que esto, Alaska salta (con espera entre saltos). */
  jumpIfLeaderAbove: 32,
  highJumpCooldown: 64,
  /** Cuántos frames mantiene el salto cuando salta por su cuenta (salto alto). */
  aiJumpHold: 24,

  // Reaparición con la bolsa-paracaídas
  /** Fuera de la vista (más este margen) durante tanto tiempo → reaparece. */
  offscreenMargin: 48,
  offscreenFrames: 120,
  /** Lejos de Arenita y sin avanzar durante tanto tiempo → está trabada, reaparece. */
  stuckDistance: 64,
  stuckFrames: 180,
  stuckMoveTolerance: 4,
  /** Entra por arriba de la vista, detrás de Arenita. */
  respawnAboveView: 24,
  respawnOffsetX: 40,
  /** Bajada con la bolsa (px/frame) y deriva horizontal máxima hacia su lugar. */
  parachuteFallSpeed: 1,
  parachuteDrift: 2,
  /** Suelta la bolsa al llegar a esta altura sobre Arenita (si no está dentro de algo sólido). */
  respawnReleaseAbove: 40,

  // Ladrido
  /** Arenita quieta este tiempo → Alaska ladra. */
  barkLeaderIdle: 180,
  barkCooldown: 600,
  /** Cuánto dura el "¡Guau!" en pantalla. */
  barkDuration: 40,
  /** Radio en que el ladrido aturde enemigos débiles (Fase 6). */
  barkRadius: 64,
  /** Alaska ladra solo si está cerca de Arenita. */
  barkMaxDistance: 96,

  // Modo 2 jugadores
  /** Sin entradas del jugador 2 durante tanto tiempo → vuelve la IA. */
  player2IdleFrames: 300,
} as const;
