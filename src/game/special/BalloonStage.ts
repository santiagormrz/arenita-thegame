/**
 * La etapa especial: Arenita y Alaska en un globo aerostático que avanza solo sobre el río.
 * El quemador (salto o arriba) lo sube; abajo lo baja más rápido; los costados lo mueven
 * dentro de la pantalla. Hay que juntar croquetas sin chocar pájaros ni nubes de tormenta:
 * con la cuota al final, el ovillo de lana viene volando. Lógica pura.
 */
import { BALLOON } from './balloonConstants';
import { buildCourse, type Course, type HazardKind } from './balloonCourse';

export interface BalloonInput {
  x: -1 | 0 | 1;
  /** Quemador (sube). */
  lift: boolean;
  /** Abre la válvula (baja más rápido). */
  sink: boolean;
}

export type BalloonPhase = 'intro' | 'fly' | 'ovillo' | 'won' | 'lost';

export type BalloonEvent =
  | { type: 'croqueta'; x: number; y: number }
  | { type: 'hurt'; lost: number; x: number; y: number }
  | { type: 'quota' }
  | { type: 'ovillo' }
  | { type: 'won' }
  | { type: 'lost' }
  | { type: 'done' };

export interface Hazard {
  kind: HazardKind;
  x: number;
  y: number;
  /** Altura de partida (los pájaros ondulan alrededor). */
  y0: number;
  t: number;
}

export interface Box {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export class BalloonStage {
  readonly course: Course;
  phase: BalloonPhase = 'intro';
  /** Frames en la fase actual y en total. */
  t = 0;
  ticks = 0;
  /** Cuánto avanzó la cámara (x del mundo del borde izquierdo de la pantalla). */
  scroll = 0;
  x: number;
  y: number = BALLOON.startY;
  vx = 0;
  vy = 0;
  croquetas = 0;
  hurt = 0;
  /** Quemador prendido este paso (para el dibujo y el sonido). */
  burning = false;
  readonly taken: boolean[];
  readonly hazards: Hazard[];
  /** Ya avisó que llegó a la cuota. */
  private quotaReached = false;
  /** Terminó: la escena puede irse. */
  done = false;

  constructor(index: number) {
    this.course = buildCourse(index);
    this.x = BALLOON.startScreenX;
    this.taken = this.course.croquetas.map(() => false);
    this.hazards = this.course.hazards.map((h) => ({ kind: h.kind, x: h.x, y: h.y, y0: h.y, t: 0 }));
  }

  get quota(): number {
    return this.course.quota;
  }

  get total(): number {
    return this.course.croquetas.length;
  }

  /** Cuánto del recorrido hizo (0 a 1). */
  get progress(): number {
    return Math.min(1, this.scroll / BALLOON.courseLength);
  }

  get box(): Box {
    return { x0: this.x - BALLOON.halfWidth, y0: this.y - BALLOON.top, x1: this.x + BALLOON.halfWidth, y1: this.y + BALLOON.bottom };
  }

  /** Dónde está el ovillo mientras viene volando (null si no está). */
  get ovilloPos(): { x: number; y: number } | null {
    if (this.phase !== 'ovillo' && this.phase !== 'won') return null;
    const k = this.phase === 'won' ? 1 : Math.min(1, this.t / BALLOON.ovilloFrames);
    const from = { x: this.scroll + 400, y: 50 };
    const ease = 1 - (1 - k) * (1 - k);
    return { x: from.x + (this.x - from.x) * ease, y: from.y + (this.y - BALLOON.top - 8 - from.y) * ease - Math.sin(k * Math.PI) * 30 };
  }

  hazardBox(h: Hazard): Box {
    const s = h.kind === 'bird' ? BALLOON.bird : BALLOON.cloud;
    return { x0: h.x - s.halfWidth, y0: h.y - s.halfHeight, x1: h.x + s.halfWidth, y1: h.y + s.halfHeight };
  }

  step(input: BalloonInput): BalloonEvent[] {
    const out: BalloonEvent[] = [];
    this.ticks++;
    this.t++;
    switch (this.phase) {
      case 'intro':
        this.fly(input, false);
        if (this.t >= BALLOON.introFrames) this.enter('fly');
        break;
      case 'fly':
        this.scroll += BALLOON.scrollSpeed;
        this.x += BALLOON.scrollSpeed;
        this.fly(input, true);
        this.collect(out);
        this.collide(out);
        if (this.scroll >= BALLOON.courseLength) {
          if (this.croquetas >= this.quota) {
            this.enter('ovillo');
          } else {
            this.enter('lost');
            out.push({ type: 'lost' });
          }
        }
        break;
      case 'ovillo':
        this.fly(input, false);
        if (this.t >= BALLOON.ovilloFrames) {
          this.enter('won');
          out.push({ type: 'ovillo' }, { type: 'won' });
        }
        break;
      case 'won':
      case 'lost':
        this.fly(input, false);
        if (this.t >= BALLOON.resultFrames && !this.done) {
          this.done = true;
          out.push({ type: 'done' });
        }
        break;
    }
    this.stepHazards();
    return out;
  }

  private enter(p: BalloonPhase): void {
    this.phase = p;
    this.t = 0;
  }

  /** Mueve el globo. Sin control (intro y final) se queda flotando parejo. */
  private fly(input: BalloonInput, control: boolean): void {
    this.burning = control && input.lift;
    if (this.hurt > 0) this.hurt--;
    if (control) {
      this.vy += BALLOON.gravity;
      if (input.lift) this.vy -= BALLOON.lift;
      if (input.sink) this.vy += BALLOON.sink;
      if (input.x !== 0) this.vx += input.x * BALLOON.accelX;
      else this.vx -= Math.sign(this.vx) * Math.min(Math.abs(this.vx), BALLOON.frictionX);
    } else {
      this.vy *= 0.9;
      this.vx *= 0.9;
      this.vy += Math.sin(this.ticks / 30) * 0.01;
    }
    this.vx = Math.max(-BALLOON.maxVX, Math.min(BALLOON.maxVX, this.vx));
    this.vy = Math.max(-BALLOON.maxRise, Math.min(BALLOON.maxFall, this.vy));
    this.x += this.vx;
    this.y += this.vy;
    const sx = this.x - this.scroll;
    if (sx < BALLOON.minScreenX || sx > BALLOON.maxScreenX) {
      this.x = this.scroll + Math.max(BALLOON.minScreenX, Math.min(BALLOON.maxScreenX, sx));
      this.vx = 0;
    }
    if (this.y < BALLOON.minY || this.y > BALLOON.maxY) {
      this.y = Math.max(BALLOON.minY, Math.min(BALLOON.maxY, this.y));
      this.vy = 0;
    }
  }

  private collect(out: BalloonEvent[]): void {
    const b = this.box;
    const r = BALLOON.pickRadius;
    this.course.croquetas.forEach((c, i) => {
      if (this.taken[i] || c.x < b.x0 - r || c.x > b.x1 + r || c.y < b.y0 - r || c.y > b.y1 + r) return;
      this.taken[i] = true;
      this.croquetas++;
      out.push({ type: 'croqueta', x: c.x, y: c.y });
    });
    if (!this.quotaReached && this.croquetas >= this.quota) {
      this.quotaReached = true;
      out.push({ type: 'quota' });
    }
  }

  private collide(out: BalloonEvent[]): void {
    if (this.hurt > 0) return;
    const b = this.box;
    for (const h of this.hazards) {
      const hb = this.hazardBox(h);
      if (hb.x1 < b.x0 || hb.x0 > b.x1 || hb.y1 < b.y0 || hb.y0 > b.y1) continue;
      const lost = Math.min(this.croquetas, BALLOON.hurtLoss);
      this.croquetas -= lost;
      this.hurt = BALLOON.hurtFrames;
      this.vy = BALLOON.hurtPush * (h.y < this.y ? 1 : -1);
      this.vx = -1;
      out.push({ type: 'hurt', lost, x: this.x, y: this.y });
      return;
    }
  }

  private stepHazards(): void {
    for (const h of this.hazards) {
      h.t++;
      if (h.kind !== 'bird') continue;
      // Los pájaros arrancan a volar cuando entran a la pantalla.
      if (h.x - this.scroll > 470) continue;
      h.x -= BALLOON.bird.speed;
      h.y = h.y0 + Math.sin((h.t / BALLOON.bird.wavePeriod) * Math.PI * 2) * BALLOON.bird.wave;
    }
  }
}
