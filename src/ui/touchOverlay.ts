import type { ActionFlags } from '../core/input/actions';
import type { TouchSource } from '../core/input/TouchSource';
import type { Circle } from '../core/input/touchLayout';

/**
 * Botones táctiles dibujados en un canvas transparente encima del juego (en píxeles de la
 * ventana, igual que los dedos). Solo se ve en pantallas táctiles. Con el celular parado, pide
 * girarlo: el juego es apaisado.
 */
const STYLE = {
  // Tenues para no distraer; lo apretado se ilumina para que se note el toque.
  fill: 'rgba(26, 20, 48, 0.18)',
  fillDown: 'rgba(255, 211, 154, 0.35)',
  line: 'rgba(255, 246, 232, 0.28)',
  arrow: 'rgba(255, 246, 232, 0.42)',
  arrowDown: 'rgba(255, 211, 154, 0.9)',
  label: 'rgba(255, 246, 232, 0.5)',
  shade: 'rgba(14, 10, 28, 0.94)',
  text: '#fff6e8',
} as const;
const FONT = 'bold {size}px system-ui, sans-serif';

export class TouchOverlay {
  private readonly canvas: HTMLCanvasElement;
  private readonly ctx: CanvasRenderingContext2D;
  private readonly coarse: boolean;
  private frame = 0;

  constructor(
    parent: HTMLElement,
    private readonly touch: TouchSource,
  ) {
    this.canvas = document.createElement('canvas');
    Object.assign(this.canvas.style, { position: 'fixed', inset: '0', width: '100%', height: '100%', pointerEvents: 'none', zIndex: '10' });
    parent.appendChild(this.canvas);
    const ctx = this.canvas.getContext('2d');
    if (!ctx) throw new Error('Sin canvas 2D para los controles táctiles');
    this.ctx = ctx;
    this.coarse = window.matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 0;
    const redraw = () => this.schedule();
    window.addEventListener('resize', redraw);
    window.addEventListener('orientationchange', redraw);
    document.addEventListener('fullscreenchange', redraw);
    touch.onChange(redraw);
    this.schedule();
  }

  /** Se ve en celulares y tablets, o en cuanto alguien toca la pantalla. */
  get visible(): boolean {
    return this.coarse || this.touch.used;
  }

  private schedule(): void {
    if (this.frame) return;
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      this.draw();
    });
  }

  private draw(): void {
    const dpr = window.devicePixelRatio || 1;
    const w = window.innerWidth;
    const h = window.innerHeight;
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) {
      this.canvas.width = Math.round(w * dpr);
      this.canvas.height = Math.round(h * dpr);
    }
    const ctx = this.ctx;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    if (!this.visible) return;
    if (h > w) {
      this.drawRotateHint(w, h);
      return;
    }
    const layout = this.touch.layout;
    const down = this.touch.pressed();
    this.drawDpad(layout.dpad, down);
    this.button(layout.jump, down.jump);
    this.label(layout.jump, 'Saltar', layout.jump.r * 0.42);
    this.button(layout.pause, down.pause);
    this.pauseIcon(layout.pause);
  }

  private button(c: Circle, pressed: boolean): void {
    const ctx = this.ctx;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fillStyle = pressed ? STYLE.fillDown : STYLE.fill;
    ctx.fill();
    ctx.lineWidth = Math.max(2, c.r * 0.05);
    ctx.strokeStyle = STYLE.line;
    ctx.stroke();
  }

  private drawDpad(c: Circle, down: ActionFlags): void {
    this.button(c, false);
    const ctx = this.ctx;
    const dirs: [keyof ActionFlags, number][] = [
      ['right', 0],
      ['down', Math.PI / 2],
      ['left', Math.PI],
      ['up', -Math.PI / 2],
    ];
    for (const [action, angle] of dirs) {
      const tip = c.r * 0.82;
      const base = c.r * 0.5;
      const half = c.r * 0.2;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);
      ctx.beginPath();
      ctx.moveTo(c.x + cos * tip, c.y + sin * tip);
      ctx.lineTo(c.x + cos * base - sin * half, c.y + sin * base + cos * half);
      ctx.lineTo(c.x + cos * base + sin * half, c.y + sin * base - cos * half);
      ctx.closePath();
      ctx.fillStyle = down[action] ? STYLE.arrowDown : STYLE.arrow;
      ctx.fill();
    }
  }

  private label(c: Circle, text: string, size: number): void {
    const ctx = this.ctx;
    ctx.font = FONT.replace('{size}', String(Math.round(size)));
    ctx.fillStyle = STYLE.label;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, c.x, c.y);
  }

  private pauseIcon(c: Circle): void {
    const ctx = this.ctx;
    const bw = c.r * 0.22;
    const bh = c.r * 0.9;
    ctx.fillStyle = STYLE.arrow;
    ctx.fillRect(c.x - bw * 1.6, c.y - bh / 2, bw, bh);
    ctx.fillRect(c.x + bw * 0.6, c.y - bh / 2, bw, bh);
  }

  private drawRotateHint(w: number, h: number): void {
    const ctx = this.ctx;
    ctx.fillStyle = STYLE.shade;
    ctx.fillRect(0, 0, w, h);
    const u = Math.min(w, h);
    // Un celular acostado, dibujado con líneas.
    const pw = u * 0.42;
    const ph = u * 0.24;
    ctx.lineWidth = Math.max(2, u * 0.012);
    ctx.strokeStyle = STYLE.text;
    ctx.strokeRect(w / 2 - pw / 2, h / 2 - ph - u * 0.04, pw, ph);
    ctx.font = FONT.replace('{size}', String(Math.round(u * 0.07)));
    ctx.fillStyle = STYLE.text;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.fillText('Girá el celular', w / 2, h / 2 + u * 0.04);
  }
}
