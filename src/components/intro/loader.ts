/**
 * The loading screen. Progress is real: SunriseIntro registers the things the
 * first scene needs (fonts, the 3D code, the 3D world, its first frame) as
 * weighted tasks and marks each one done. While a task is still pending the
 * figure creeps a little toward it, so the climb never stalls dead, but it
 * only reaches 100 % when every task is done. At 100 % the flower flares,
 * delicate petals cascade from the top of the screen, and the screen fades
 * into the first scene as they fall.
 */
import { LOADER_PETALS, LOADER_SEEDS, LOADER_TICKS } from "./Loader";

interface Task {
  w: number;
  done: boolean;
  age: number;
}

interface Petal {
  x: number;
  y: number;
  vx: number;
  vy: number;
  rot: number;
  spin: number;
  flip: number;
  flipV: number;
  sway: number;
  swayF: number;
  ph: number;
  s: number;
  a: number;
  sprite: number;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/* petal sprites: slender, translucent, round-tipped; a few tints, each sharp and soft-focus */
const TINTS: [string, string, string][] = [
  ["#c4560c", "#ffb21e", "#fff0bf"], // gold
  ["#d9790e", "#ffd04a", "#fffbe6"], // lemon
  ["#b9480e", "#ff9a2a", "#ffe2b0"], // amber
  ["#d68a5a", "#ffd6a8", "#fff8ef"], // cream
  ["#c25a3a", "#ffb48a", "#ffeedd"], // rose-gold
];
const SPRITE_W = 120;
const SPRITE_H = 44;

function petalSprite(tint: [string, string, string], blur: number): HTMLCanvasElement {
  const pad = 8;
  const c = document.createElement("canvas");
  c.width = SPRITE_W + pad * 2;
  c.height = SPRITE_H + pad * 2;
  const g = c.getContext("2d")!;
  g.translate(pad, pad + SPRITE_H / 2);
  if (blur) g.filter = `blur(${blur}px)`;
  const L = SPRITE_W;
  const W = SPRITE_H / 2 - 2;
  const outline = () => {
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(L * 0.14, -W * 0.7, L * 0.42, -W, L * 0.66, -W * 0.92);
    g.bezierCurveTo(L * 0.88, -W * 0.82, L, -W * 0.42, L, 0);
    g.bezierCurveTo(L, W * 0.42, L * 0.88, W * 0.82, L * 0.66, W * 0.92);
    g.bezierCurveTo(L * 0.42, W, L * 0.14, W * 0.7, 0, 0);
    g.closePath();
  };
  const grad = g.createLinearGradient(0, 0, L, 0);
  grad.addColorStop(0, tint[0]);
  grad.addColorStop(0.45, tint[1]);
  grad.addColorStop(1, tint[2]);
  outline();
  g.globalAlpha = 0.88;
  g.fillStyle = grad;
  g.fill();
  // a paler, translucent margin, as in a real petal held to the light
  g.save();
  outline();
  g.clip();
  const edge = g.createLinearGradient(0, -W, 0, W);
  edge.addColorStop(0, "rgba(255,248,225,0.5)");
  edge.addColorStop(0.28, "rgba(255,248,225,0)");
  edge.addColorStop(0.72, "rgba(255,248,225,0)");
  edge.addColorStop(1, "rgba(255,248,225,0.35)");
  g.globalAlpha = 1;
  g.fillStyle = edge;
  g.fillRect(0, -W, L, W * 2);
  // midrib and fine veins
  g.strokeStyle = "rgba(255,250,232,0.4)";
  g.lineWidth = 1;
  g.beginPath();
  g.moveTo(3, 0);
  g.quadraticCurveTo(L * 0.5, 0.6, L * 0.9, 0);
  g.stroke();
  g.strokeStyle = "rgba(150,60,10,0.18)";
  g.lineWidth = 0.7;
  for (const k of [-0.55, -0.28, 0.28, 0.55]) {
    g.beginPath();
    g.moveTo(8, k * 3);
    g.quadraticCurveTo(L * 0.45, k * W * 0.9, L * 0.86, k * W * 1.05);
    g.stroke();
  }
  g.restore();
  return c;
}

export interface LoaderOptions {
  reduced: boolean;
  low: boolean;
  /** the shortest time the climb may take, in seconds */
  minDuration: number;
  /** finish anyway after this long, in seconds (the scene keeps loading behind) */
  maxDuration: number;
  /** the screen has faded enough for the visitor to scroll on */
  onUnlock: () => void;
  /** the screen is gone */
  onDone: () => void;
}

export class LoadingScreen {
  paused = false;
  /** the figure on screen, 0..100 */
  shown = 0;
  private time = 0;
  private tasks: Task[] = [];
  private outro = -1; // seconds since 100 %, or -1
  private unlocked = false;
  private finished = false;
  private cascadeOn = false;
  private petals: Petal[] = [];
  private sprites: HTMLCanvasElement[] = [];
  private W = 0;
  private H = 0;
  private dpr = 1;
  private lastStep = -1;

  private bg: HTMLElement;
  private center: HTMLElement;
  private aura: HTMLElement;
  private num: HTMLElement;
  private ring: SVGElement;
  private head: SVGElement;
  private petalEls: SVGElement[];
  private ticks: SVGElement[];
  private seeds: SVGElement[];
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;

  constructor(
    private el: HTMLElement,
    private o: LoaderOptions,
  ) {
    const q = <T extends Element>(s: string) => el.querySelector<T>(s)!;
    this.bg = q("[data-loader-bg]");
    this.center = q("[data-loader-center]");
    this.aura = q("[data-loader-aura]");
    this.num = q("[data-loader-num]");
    this.ring = q("[data-loader-ring]");
    this.head = q("[data-loader-head]");
    this.petalEls = [...el.querySelectorAll<SVGElement>("[data-loader-petal]")];
    this.ticks = [...el.querySelectorAll<SVGElement>("[data-loader-tick]")];
    this.seeds = [...el.querySelectorAll<SVGElement>("[data-loader-seed]")];
    this.canvas = q("[data-loader-petals]");
    this.ctx = this.canvas.getContext("2d")!;
    el.hidden = false;
    el.style.pointerEvents = "auto";
    this.bg.style.opacity = "1";
  }

  get active() {
    return !this.finished;
  }

  /** Register a piece of loading work; call the returned function when it is done. */
  task(weight: number): () => void {
    const t: Task = { w: weight, done: false, age: 0 };
    this.tasks.push(t);
    return () => {
      t.done = true;
    };
  }

  /** Leave at once, without the cascade (a visitor arriving by a link to a later section). */
  dismiss() {
    this.finish();
  }

  resize(w: number, h: number) {
    this.W = w;
    this.H = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.o.low ? 1.5 : 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
  }

  /** Advance the loader by `seconds` (debug: for stills, with `paused`). */
  step(seconds: number) {
    for (let t = 0; t < seconds - 1e-6; t += 1 / 30) this.advance(Math.min(1 / 30, seconds - t));
  }

  frame(dt: number) {
    if (this.paused || this.finished) return;
    this.advance(dt);
  }

  private target() {
    let total = 0;
    let got = 0;
    for (const t of this.tasks) {
      total += t.w;
      // a pending task creeps toward 80 % of its share, so the figure keeps moving while it waits
      got += t.done ? t.w : t.w * 0.8 * (1 - Math.exp(-t.age / 1.8));
    }
    return total ? got / total : 1;
  }

  private advance(dt: number) {
    this.time += dt;
    for (const t of this.tasks) if (!t.done) t.age += dt;
    if (this.time > this.o.maxDuration) for (const t of this.tasks) t.done = true;

    if (this.outro < 0) {
      const allDone = this.tasks.every((t) => t.done);
      const cap = (100 * this.time) / this.o.minDuration; // never faster than minDuration
      const goal = Math.min(allDone ? 100 : 99, this.target() * 100, cap);
      // ease toward the goal, quick enough to feel alive, never backwards
      this.shown = Math.max(this.shown, this.shown + (goal - this.shown) * (1 - Math.exp(-dt * 5)) + (goal > this.shown ? dt * 6 : 0));
      this.shown = Math.min(this.shown, goal);
      if (allDone && this.shown >= 99.95) {
        this.shown = 100;
        this.outro = 0;
      }
      this.paintProgress();
      return;
    }
    this.outro += dt;
    this.paintOutro(dt);
  }

  private paintProgress() {
    const v = this.shown;
    this.ring.setAttribute("stroke-dashoffset", (100 - v).toFixed(2));
    this.head.setAttribute("transform", `rotate(${(v * 3.6).toFixed(2)})`);
    this.head.setAttribute("opacity", v > 0.3 ? "1" : "0");
    const step = Math.floor(v * 4);
    if (step === this.lastStep) return;
    this.lastStep = step;
    const n = Math.floor(v);
    this.num.textContent = String(n);
    this.center.setAttribute("aria-valuenow", String(n));
    const per = 100 / LOADER_PETALS;
    this.petalEls.forEach((p, i) => {
      const f = clamp((v - i * per) / per);
      p.setAttribute("opacity", f.toFixed(2));
      const k = 0.55 + 0.45 * (1 - Math.pow(1 - f, 3));
      p.setAttribute("transform", `scale(${(0.6 * k).toFixed(3)} ${(0.42 * k).toFixed(3)})`);
    });
    const lit = Math.floor((v / 100) * LOADER_TICKS);
    this.ticks.forEach((t, i) => t.setAttribute("opacity", i < lit ? "0.85" : "0.16"));
    const seeds = Math.floor((v / 100) * LOADER_SEEDS);
    this.seeds.forEach((s, i) => s.setAttribute("opacity", i < seeds ? (0.5 + 0.5 * ((i * 7) % 5) / 4).toFixed(2) : "0"));
  }

  private paintOutro(dt: number) {
    const t = this.outro;
    const reduced = this.o.reduced;
    if (reduced) {
      this.center.style.opacity = String(1 - smooth(0.15, 0.6, t));
      this.bg.style.opacity = String(1 - smooth(0.3, 0.9, t));
      if (t > 0.55) this.unlock();
      if (t > 0.95) this.finish();
      return;
    }
    // the flower flares, then lifts away into light as the petals begin to fall
    const flare = Math.sin(Math.PI * smooth(0, 0.7, t));
    this.aura.style.opacity = String(0.75 + 0.6 * flare);
    this.aura.style.transform = `scale(${(1 + 0.55 * flare + 0.4 * smooth(0.5, 1.6, t)).toFixed(3)})`;
    const go = smooth(0.45, 1.45, t);
    this.center.style.opacity = String(1 - go);
    this.center.style.transform = `scale(${(1 + 0.05 * smooth(0, 0.4, t) + 0.22 * go).toFixed(3)})`;
    this.center.style.filter = go > 0 ? `blur(${(go * 10).toFixed(1)}px) brightness(${(1 + flare * 0.5).toFixed(2)})` : `brightness(${(1 + flare * 0.5).toFixed(2)})`;
    if (t >= 0.3 && !this.cascadeOn) this.startCascade();
    this.bg.style.opacity = String(1 - smooth(0.8, 2.3, t));
    if (t > 1.5) this.unlock();
    this.drawCascade(dt);
    if ((t > 2.4 && this.petals.length === 0) || t > 8) this.finish();
  }

  private unlock() {
    if (this.unlocked) return;
    this.unlocked = true;
    this.el.style.pointerEvents = "none";
    this.o.onUnlock();
  }

  private finish() {
    if (this.finished) return;
    this.unlock();
    this.finished = true;
    this.petals.length = 0;
    this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.el.hidden = true;
    this.o.onDone();
  }

  private startCascade() {
    this.cascadeOn = true;
    if (!this.sprites.length) for (const tint of TINTS) this.sprites.push(petalSprite(tint, 0), petalSprite(tint, 2.6));
    const { W, H } = this;
    const n = this.o.low ? 90 : 170;
    const scale = Math.min(1.25, Math.max(0.7, Math.min(W, H) / 760));
    for (let i = 0; i < n; i++) {
      const z = Math.random(); // depth: 0 far, 1 near
      const near = z > 0.95; // a few large, soft-focus petals drift close to the eye
      const far = z < 0.35;
      const tint = Math.random() < 0.4 ? 0 : 1 + Math.floor(Math.random() * (TINTS.length - 1));
      this.petals.push({
        x: -0.08 * W + Math.random() * W * 1.16,
        y: -40 - Math.pow(Math.random(), 0.8) * H * 0.85,
        vx: W * 0.012 * (Math.random() - 0.3),
        vy: H * (0.42 + 0.3 * z + Math.random() * 0.12),
        rot: Math.random() * Math.PI * 2,
        spin: (Math.random() - 0.5) * 2.4,
        flip: Math.random() * Math.PI * 2,
        flipV: 2 + Math.random() * 3.4,
        sway: 14 + Math.random() * 36,
        swayF: 0.6 + Math.random() * 0.9,
        ph: Math.random() * Math.PI * 2,
        s: scale * (near ? 0.8 + Math.random() * 0.3 : far ? 0.22 + z * 0.4 : 0.32 + z * 0.42),
        a: near ? 0.5 : far ? 0.45 + z : 0.92,
        sprite: tint * 2 + (near || z < 0.12 ? 1 : 0),
      });
    }
    this.petals.sort((a, b) => a.s - b.s); // far ones first
  }

  private drawCascade(dt: number) {
    const { ctx, W, H, dpr } = this;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    if (!this.cascadeOn) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const fadeOut = 1 - smooth(5.5, 7.5, this.outro);
    let w = 0;
    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i];
      p.y += p.vy * dt * (0.82 + 0.18 * Math.sin(p.flip)); // they catch the air as they turn
      p.x += p.vx * dt;
      p.rot += p.spin * dt;
      p.flip += p.flipV * dt;
      p.ph += p.swayF * dt * Math.PI * 2;
      if (p.y > H + 80) continue;
      this.petals[w++] = p;
      if (p.y < -60) continue;
      const x = p.x + Math.sin(p.ph) * p.sway;
      const face = Math.cos(p.flip); // edge-on at 0
      const spr = this.sprites[p.sprite];
      ctx.save();
      ctx.translate(x, p.y);
      ctx.rotate(p.rot + Math.sin(p.ph) * 0.35);
      ctx.scale(p.s, p.s * Math.max(0.1, Math.abs(face)));
      ctx.globalAlpha = p.a * fadeOut * (0.75 + 0.25 * Math.abs(face));
      ctx.drawImage(spr, -spr.width * 0.42, -spr.height / 2);
      // a glint as the petal turns its face to the light
      const glint = Math.max(0, Math.sin(p.flip)) ** 6;
      if (glint > 0.05) {
        ctx.globalCompositeOperation = "lighter";
        ctx.globalAlpha = 0.35 * glint * p.a * fadeOut;
        ctx.drawImage(spr, -spr.width * 0.42, -spr.height / 2);
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();
    }
    this.petals.length = w;
  }
}
