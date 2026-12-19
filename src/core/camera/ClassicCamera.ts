import { CAMERA } from '../../physics/constants';

/** Lo que la cámara necesita saber del personaje que sigue. */
export interface CameraTarget {
  x: number;
  y: number;
  xsp: number;
  gsp: number;
  grounded: boolean;
  lookingUp: boolean;
  crouching: boolean;
}

export interface CameraBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Cámara estilo plataformas clásicos: ventana horizontal de seguimiento con look-ahead,
 * punto focal vertical (con ventana en el aire), mirar arriba/abajo, lag tras el spin dash
 * y límites del nivel. Lógica pura: `x`/`y` son la esquina superior izquierda de la vista.
 */
export class ClassicCamera {
  x = 0;
  y = 0;
  /** Look-ahead horizontal actual (px, positivo = mira a la derecha). */
  lookahead = 0;
  /** Desplazamiento vertical por mirar arriba (negativo) o abajo (positivo). */
  lookShift = 0;
  private lookTimer = 0;
  private lagFrames = 0;

  constructor(
    readonly viewWidth: number,
    readonly viewHeight: number,
    public bounds: CameraBounds,
  ) {}

  /** Centra la cámara de golpe en el objetivo (inicio de nivel, reaparición). */
  snapTo(target: CameraTarget): void {
    this.lookahead = 0;
    this.lookShift = 0;
    this.lookTimer = 0;
    this.lagFrames = 0;
    this.x = target.x - this.viewWidth / 2;
    this.y = target.y - CAMERA.focalY;
    this.clamp();
  }

  /** Congela el seguimiento horizontal unos frames (al soltar el spin dash). */
  lag(frames: number = CAMERA.spindashLagFrames): void {
    this.lagFrames = frames;
  }

  update(t: CameraTarget): void {
    this.updateLookahead(t);
    this.updateHorizontal(t);
    this.updateLook(t);
    this.updateVertical(t);
    this.clamp();
  }

  private updateLookahead(t: CameraTarget): void {
    const speed = t.grounded ? t.gsp : t.xsp;
    const target = Math.abs(speed) >= CAMERA.lookaheadSpeedThreshold ? Math.sign(speed) * CAMERA.lookaheadMax : 0;
    this.lookahead = approach(this.lookahead, target, CAMERA.lookaheadPan);
  }

  private updateHorizontal(t: CameraTarget): void {
    if (this.lagFrames > 0) {
      this.lagFrames--;
      return;
    }
    // El personaje se mantiene en [centro - ventana, centro], corrido por el look-ahead.
    const right = this.viewWidth / 2 - this.lookahead;
    const left = right - CAMERA.horizontalWindow;
    const screenX = t.x - this.x;
    if (screenX < left) this.x -= Math.min(left - screenX, CAMERA.maxScrollSpeed);
    else if (screenX > right) this.x += Math.min(screenX - right, CAMERA.maxScrollSpeed);
  }

  private updateLook(t: CameraTarget): void {
    const looking = t.grounded && (t.lookingUp || t.crouching);
    this.lookTimer = looking ? this.lookTimer + 1 : 0;
    let target = 0;
    if (looking && this.lookTimer >= CAMERA.lookDelayFrames) {
      target = t.lookingUp ? -CAMERA.lookUpMax : CAMERA.lookDownMax;
    }
    this.lookShift = approach(this.lookShift, target, CAMERA.lookPan);
  }

  private updateVertical(t: CameraTarget): void {
    const focal = CAMERA.focalY + this.lookShift;
    const screenY = t.y - this.y;
    const diff = screenY - focal;
    if (t.grounded) {
      const cap = Math.abs(t.gsp) >= CAMERA.groundFastSpeed ? CAMERA.groundScrollFast : CAMERA.groundScrollSlow;
      this.y += clamp(diff, -cap, cap);
    } else if (Math.abs(diff) > CAMERA.airWindow) {
      const over = diff - Math.sign(diff) * CAMERA.airWindow;
      this.y += clamp(over, -CAMERA.maxScrollSpeed, CAMERA.maxScrollSpeed);
    }
  }

  private clamp(): void {
    const b = this.bounds;
    this.x = clamp(this.x, b.left, Math.max(b.left, b.right - this.viewWidth));
    this.y = clamp(this.y, b.top, Math.max(b.top, b.bottom - this.viewHeight));
  }
}

function approach(value: number, target: number, step: number): number {
  if (value < target) return Math.min(value + step, target);
  if (value > target) return Math.max(value - step, target);
  return value;
}

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}
