/**
 * The wordmark, written in petals.
 *
 * A 2D canvas laid exactly over the first view. For each letter in turn,
 * petals peel away from the flower, tumble through the air and gather into
 * the shape of the glyph (sampled from the real font, at its real place on
 * screen). As they settle, the crisp letter emerges beneath them and they
 * melt into it; a few drift away. Each new letter breathes out a little
 * fragrance: a warm glow, slow curling wisps of scent and grains of pollen
 * that rise and twinkle, and keep rising, gently, while the first view is
 * on screen.
 *
 * Everything runs on the writer's own clock (real time, advanced by frame()),
 * so it pauses with the page and replays exactly.
 */
import { clamp, lerp, rng } from "./timeline";

export interface WriterOptions {
  low: boolean;
  /** letter i emerging: k runs 0 → 1 over GLYPH_IN seconds once its petals have gathered */
  onGlyph: (i: number, k: number) => void;
  /** every letter is in and clearly visible */
  onDone: () => void;
}

interface Letter {
  start: number; // when its first petal leaves the flower
  reveal: number; // when the glyph begins to emerge
  done: number; // when its petals have melted away
  cx: number;
  cy: number;
  size: number; // font size, px
  top: { x: number; y: number }[]; // a few points along its upper part, where the scent rises from
  revealed: boolean;
  k: number;
}

interface Petal {
  letter: number;
  launch: number;
  dur: number;
  fade: number; // when it starts to melt into the letter
  drift: boolean; // instead of melting, it floats away
  x0: number; y0: number; x1: number; y1: number; x2: number; y2: number; x3: number; y3: number;
  rot: number; spin: number; flip: number; flipSpin: number;
  len: number;
  sprite: number;
  vx: number; vy: number; // drift
}

interface Wisp {
  t: number;
  life: number;
  x: number;
  y: number;
  vy: number;
  amp: number;
  freq: number;
  phase: number;
  width: number;
  tint: number; // 0 = warm gold, 1 = rose
  pts: number[]; // x, y, age … (newest last)
  acc: number;
}

interface Mote {
  t: number;
  life: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  tw: number;
}

interface Aura {
  t: number;
  x: number;
  y: number;
  r: number;
}

const STAGGER = 0.19; // between letters
const WORD_GAP = 0.32; // a breath before "Tech"
const SPREAD = 0.4; // a letter's petals leave over this long
const FLIGHT = [0.9, 1.25];
const MELT = 0.55;
const GLYPH_IN = 0.8; // how long a letter takes to emerge

const easeOut = (t: number) => 1 - Math.pow(1 - t, 2.4);

/** Petal sprites: a broad, round-tipped sunflower petal, base on the left, in a few warm tints. */
function petalSprites() {
  const tints: [string, string, string, string][] = [
    ["#b8420a", "#ff9414", "#ffc12a", "#fff0b8"],
    ["#a33206", "#ff7e10", "#ffb020", "#ffe08a"],
    ["#c45a0c", "#ffab1c", "#ffd148", "#fff6d0"],
    ["#9c2c08", "#f26a12", "#ffa21c", "#ffd77a"],
  ];
  return tints.map(([a, b, c, d]) => {
    const cv = document.createElement("canvas");
    cv.width = 96;
    cv.height = 40;
    const g = cv.getContext("2d")!;
    const path = () => {
      g.beginPath();
      g.moveTo(3, 20);
      g.bezierCurveTo(16, 9, 38, 3, 64, 3.5);
      g.bezierCurveTo(86, 4, 94, 11, 94, 20);
      g.bezierCurveTo(94, 29, 86, 36, 64, 36.5);
      g.bezierCurveTo(38, 37, 16, 31, 3, 20);
      g.closePath();
    };
    path();
    const fill = g.createLinearGradient(0, 0, 96, 0);
    fill.addColorStop(0, a);
    fill.addColorStop(0.24, b);
    fill.addColorStop(0.62, c);
    fill.addColorStop(1, d);
    g.fillStyle = fill;
    g.fill();
    g.save();
    path();
    g.clip();
    // cupped: the margins a shade deeper
    const cup = g.createLinearGradient(0, 0, 0, 40);
    cup.addColorStop(0, "rgba(150,40,0,0.32)");
    cup.addColorStop(0.3, "rgba(150,40,0,0)");
    cup.addColorStop(0.7, "rgba(150,40,0,0)");
    cup.addColorStop(1, "rgba(150,40,0,0.38)");
    g.fillStyle = cup;
    g.fillRect(0, 0, 96, 40);
    // veins fanning from the claw
    for (let k = -3; k <= 3; k++) {
      g.strokeStyle = `rgba(${k ? "190,80,0,0.22" : "255,236,180,0.45"})`;
      g.lineWidth = k ? 0.8 : 1.1;
      g.beginPath();
      g.moveTo(4, 20);
      g.quadraticCurveTo(46, 20 + k * 4.6, 90, 20 + k * 3.4);
      g.stroke();
    }
    g.restore();
    path();
    g.strokeStyle = "rgba(255,244,205,0.55)";
    g.lineWidth = 1;
    g.stroke();
    return cv;
  });
}

/** A soft, round dot of light, for scent and pollen. */
function softDot(stops: [number, string][]) {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 64;
  const g = cv.getContext("2d")!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  stops.forEach(([o, c]) => r.addColorStop(o, c));
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return cv;
}

export class PetalWriter {
  private ctx: CanvasRenderingContext2D;
  private dpr = 1;
  private w = 0;
  private h = 0;
  private sprites = petalSprites();
  private haze = [
    softDot([
      [0, "rgba(255,228,170,0.55)"],
      [0.45, "rgba(255,196,120,0.2)"],
      [1, "rgba(255,180,100,0)"],
    ]),
    softDot([
      [0, "rgba(255,206,214,0.5)"],
      [0.45, "rgba(255,170,190,0.18)"],
      [1, "rgba(255,160,180,0)"],
    ]),
  ];
  private pollen = softDot([
    [0, "rgba(255,255,240,1)"],
    [0.2, "rgba(255,226,150,0.85)"],
    [0.55, "rgba(255,170,60,0.18)"],
    [1, "rgba(255,150,40,0)"],
  ]);
  private glow = softDot([
    [0, "rgba(255,232,170,0.5)"],
    [0.35, "rgba(255,190,110,0.22)"],
    [1, "rgba(255,150,80,0)"],
  ]);

  private letters: Letter[] = [];
  private petals: Petal[] = [];
  private wisps: Wisp[] = [];
  private motes: Mote[] = [];
  private auras: Aura[] = [];
  private t = 0;
  private playing = false;
  private finished = false;
  private nextWisp = 0;
  private nextMote = 0;
  private drawn = false;
  private r = rng(7);

  constructor(
    private canvas: HTMLCanvasElement,
    private opts: WriterOptions,
  ) {
    this.ctx = canvas.getContext("2d")!;
  }

  resize(w: number, h: number) {
    this.w = w;
    this.h = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.opts.low ? 1.5 : 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.drawn = true; // force a redraw (the canvas was cleared)
  }

  /**
   * Start writing. `glyphs` are the letters' elements in order; `word` says
   * which word each belongs to; `from` is the flower head on screen (px).
   */
  play(glyphs: HTMLElement[], word: number[], stage: HTMLElement, from: { x: number; y: number; r: number }) {
    this.reset();
    const sr = stage.getBoundingClientRect();
    const r = this.r;
    const density = this.opts.low ? 0.074 : 0.058; // sampling step, in em
    const cap = this.opts.low ? 170 : 280;
    glyphs.forEach((el, i) => {
      const start = i * STAGGER + (word[i] ? WORD_GAP : 0);
      const pts = this.sample(el, sr, density, cap);
      const size = pts.size;
      const L: Letter = {
        start,
        reveal: start + SPREAD * 0.5 + FLIGHT[0] + 0.15,
        done: 0,
        cx: pts.cx,
        cy: pts.cy,
        size,
        top: pts.top,
        revealed: false,
        k: 0,
      };
      let done = L.reveal + GLYPH_IN;
      for (const [tx, ty] of pts.list) {
        const launch = start + r() * SPREAD;
        const dur = lerp(FLIGHT[0], FLIGHT[1], r());
        const fade = Math.max(L.reveal + 0.22, launch + dur + 0.1);
        done = Math.max(done, fade + MELT);
        // leave from the rim of the flower, sweep out and up, then curve in to the letter
        const phi = r() * Math.PI * 2;
        const x0 = from.x + Math.cos(phi) * from.r * (0.55 + 0.4 * r());
        const y0 = from.y + Math.sin(phi) * from.r * (0.5 + 0.35 * r());
        const dx = tx - x0;
        const dy = ty - y0;
        const dist = Math.hypot(dx, dy) || 1;
        const side = r() < 0.5 ? -1 : 1;
        const len = size * density * lerp(1.9, 2.4, r());
        this.petals.push({
          letter: i,
          launch,
          dur,
          fade,
          drift: r() < 0.1,
          x0,
          y0,
          x1: x0 + Math.cos(phi) * from.r * 1.3 + dx * 0.15,
          y1: y0 + Math.sin(phi) * from.r * 1.1 - from.r * 0.9 - dist * 0.12,
          x2: tx - (dy / dist) * dist * 0.32 * side,
          y2: ty + (dx / dist) * dist * 0.32 * side - dist * 0.1,
          x3: tx,
          y3: ty,
          // they settle all leaning the same way, rising like small flames, so the letter reads as one weave
          rot: -Math.PI / 2 + 0.32 + (r() - 0.5) * 0.7,
          spin: (r() < 0.5 ? -1 : 1) * lerp(3, 8, r()),
          flip: r() * 0.6 - 0.3,
          flipSpin: lerp(7, 15, r()),
          len,
          sprite: Math.floor(r() * this.sprites.length),
          vx: (r() - 0.5) * 26,
          vy: -lerp(14, 30, r()),
        });
      }
      L.done = done;
      this.letters.push(L);
    });
    this.playing = true;
  }

  /** Show everything at once (reduced motion): no petals, no scent. */
  showAll(count: number) {
    this.reset();
    for (let i = 0; i < count; i++) this.opts.onGlyph(i, 1);
    this.finished = true;
    this.opts.onDone();
  }

  reset() {
    this.letters = [];
    this.petals = [];
    this.wisps = [];
    this.motes = [];
    this.auras = [];
    this.t = 0;
    this.playing = false;
    this.finished = false;
    this.nextWisp = 0;
    this.nextMote = 0;
    this.r = rng(7);
    if (this.drawn) {
      this.ctx.setTransform(1, 0, 0, 1, 0, 0);
      this.ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
      this.drawn = false;
    }
  }

  get active() {
    return this.playing;
  }

  /** For checking stills (?debug): stop the clock, or move it on in small steps. */
  paused = false;
  get time() {
    return this.t;
  }
  step(seconds: number) {
    const was = this.paused;
    this.paused = false;
    for (let left = seconds; left > 1e-6; left -= 1 / 30) this.frame(Math.min(1 / 30, left));
    this.paused = was;
  }

  /** Where the glyph sits, and a set of points filling its shape. */
  private sample(el: HTMLElement, sr: DOMRect, density: number, cap: number) {
    const cs = getComputedStyle(el);
    const size = parseFloat(cs.fontSize) || 64;
    const rect = el.getBoundingClientRect();
    const padX = 0.05 * size;
    const padY = 0.12 * size;
    const lineH = parseFloat(cs.lineHeight) || size * 0.92;
    const cw = Math.ceil(rect.width + size);
    const ch = Math.ceil(rect.height + size);
    const off = document.createElement("canvas");
    off.width = cw;
    off.height = ch;
    const g = off.getContext("2d", { willReadFrequently: true })!;
    g.font = `${cs.fontStyle} ${cs.fontWeight} ${size}px ${cs.fontFamily}`;
    g.textBaseline = "alphabetic";
    const ox = size / 2;
    const oy = size / 2;
    const m = g.measureText(el.textContent || "");
    const A = m.fontBoundingBoxAscent ?? size * 0.9;
    const D = m.fontBoundingBoxDescent ?? size * 0.25;
    const base = padY + (lineH - (A + D)) / 2 + A;
    g.fillStyle = "#000";
    g.fillText(el.textContent || "", ox + padX, oy + base);
    const data = g.getImageData(0, 0, cw, ch).data;
    const step = Math.max(2, size * density);
    const r = this.r;
    let list: [number, number][] = [];
    let sx = 0;
    let sy = 0;
    for (let y = step / 2; y < ch; y += step) {
      for (let x = step / 2; x < cw; x += step) {
        const jx = x + (r() - 0.5) * step * 0.7;
        const jy = y + (r() - 0.5) * step * 0.7;
        const a = data[(Math.round(clamp(jy, 0, ch - 1)) * cw + Math.round(clamp(jx, 0, cw - 1))) * 4 + 3];
        if (a > 140) {
          const px = rect.left - sr.left + jx - ox;
          const py = rect.top - sr.top + jy - oy;
          list.push([px, py]);
          sx += px;
          sy += py;
        }
      }
    }
    const n = list.length || 1;
    const cx = list.length ? sx / n : rect.left - sr.left + rect.width / 2;
    const cy = list.length ? sy / n : rect.top - sr.top + rect.height / 2;
    if (list.length > cap) {
      for (let k = list.length - 1; k > 0; k--) {
        const j = Math.floor(r() * (k + 1));
        [list[k], list[j]] = [list[j], list[k]];
      }
      list = list.slice(0, cap);
    }
    // the upper part of the letter, where its scent rises from
    const top = [...list].sort((a, b) => a[1] - b[1]).slice(0, Math.max(3, Math.floor(list.length * 0.2)));
    return { list, cx, cy, size, top: top.map(([x, y]) => ({ x, y })) };
  }

  /** Advance by dt seconds and draw. */
  frame(dt: number) {
    if (!this.playing) return;
    if (this.paused) dt = 0;
    const t = (this.t += dt);
    const r = this.r;
    const low = this.opts.low;

    // letters: reveal and give off their first breath of scent
    let allDone = true;
    for (let i = 0; i < this.letters.length; i++) {
      const L = this.letters[i];
      const k = clamp((t - L.reveal) / GLYPH_IN);
      if (k !== L.k) {
        L.k = k;
        this.opts.onGlyph(i, k);
      }
      if (!L.revealed && t >= L.reveal) {
        L.revealed = true;
        this.auras.push({ t: 0, x: L.cx, y: L.cy, r: L.size * 1.25 });
        for (let k = 0; k < (low ? 2 : 3); k++) this.addWisp(L, 0.2 + k * 0.45);
        for (let k = 0; k < (low ? 6 : 12); k++) this.addMote(L.cx + (r() - 0.5) * L.size * 0.6, L.cy + (r() - 0.5) * L.size * 0.7, true);
      }
      if (t < L.done) allDone = false;
    }
    if (allDone && !this.finished && this.letters.length) {
      this.finished = true;
      this.opts.onDone();
    }

    // and, while the first view is on screen, the scent keeps rising
    if (this.letters.length && t > this.letters[0].reveal) {
      if (t >= this.nextWisp) {
        const L = this.letters[Math.floor(r() * this.letters.length)];
        if (L.revealed) this.addWisp(L, 0);
        this.nextWisp = t + (low ? 1.6 : 0.8) * (0.7 + 0.6 * r());
      }
      if (t >= this.nextMote) {
        const L = this.letters[Math.floor(r() * this.letters.length)];
        if (L.revealed) this.addMote(L.cx + (r() - 0.5) * L.size * 0.7, L.cy + (r() - 0.5) * L.size * 0.6, false);
        this.nextMote = t + (low ? 0.3 : 0.14) * (0.6 + 0.8 * r());
      }
    }

    const ctx = this.ctx;
    const d = this.dpr;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, this.canvas.width, this.canvas.height);
    this.drawn = true;

    /* scent first (behind the petals): a warm glow where each letter blooms */
    ctx.globalCompositeOperation = "lighter";
    this.auras = this.auras.filter((a) => (a.t += dt) < 1.6);
    for (const a of this.auras) {
      const k = a.t / 1.6;
      const alpha = Math.sin(Math.PI * Math.min(1, k * 1.6)) * (1 - k) * 0.85;
      if (alpha <= 0) continue;
      const rr = a.r * (0.7 + 0.5 * k);
      ctx.globalAlpha = alpha;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.drawImage(this.glow, a.x - rr, a.y - rr, rr * 2, rr * 2);
    }

    /* wisps of scent: a curling filament wrapped in soft haze, widening as it rises */
    this.wisps = this.wisps.filter((w) => w.t < w.life);
    for (const w of this.wisps) {
      w.t += dt;
      if (w.t < 0) continue;
      const k = w.t / w.life;
      w.y += w.vy * dt;
      const sway = Math.sin(w.t * w.freq + w.phase) * w.amp * (0.4 + k * 1.4) + Math.sin(w.t * w.freq * 2.3 + w.phase * 2) * w.amp * 0.25;
      w.acc += dt;
      if (w.acc > 0.045 && k < 0.8) {
        w.acc = 0;
        w.pts.push(w.x + sway, w.y, 0);
      }
      for (let q = 2; q < w.pts.length; q += 3) w.pts[q] += dt;
      while (w.pts.length && w.pts[2] > 2.2) w.pts.splice(0, 3);
      const life = Math.min(1, w.t / 0.5) * (1 - Math.pow(k, 2.2));
      const n = w.pts.length / 3;
      if (n < 2) continue;
      // haze
      for (let q = 0; q < n; q++) {
        const x = w.pts[q * 3];
        const y = w.pts[q * 3 + 1];
        const age = w.pts[q * 3 + 2];
        const rr = w.width * (1 + age * 3.2);
        ctx.globalAlpha = 0.3 * life * Math.exp(-age * 1.1);
        ctx.setTransform(d, 0, 0, d, 0, 0);
        ctx.drawImage(this.haze[w.tint], x - rr, y - rr, rr * 2, rr * 2);
      }
      // the filament
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.beginPath();
      ctx.moveTo(w.pts[0], w.pts[1]);
      for (let q = 1; q < n - 1; q++) {
        const mx = (w.pts[q * 3] + w.pts[q * 3 + 3]) / 2;
        const my = (w.pts[q * 3 + 1] + w.pts[q * 3 + 4]) / 2;
        ctx.quadraticCurveTo(w.pts[q * 3], w.pts[q * 3 + 1], mx, my);
      }
      ctx.lineTo(w.pts[(n - 1) * 3], w.pts[(n - 1) * 3 + 1]);
      ctx.strokeStyle = w.tint ? "rgba(255,214,222,1)" : "rgba(255,236,196,1)";
      ctx.globalAlpha = 0.5 * life;
      ctx.lineWidth = 1.3;
      ctx.stroke();
    }

    /* pollen: grains of light that rise, sway and twinkle */
    this.motes = this.motes.filter((m) => m.t < m.life);
    for (const m of this.motes) {
      m.t += dt;
      m.x += (m.vx + Math.sin(m.t * 1.7 + m.tw) * 9) * dt;
      m.y += m.vy * dt;
      m.vy *= Math.exp(-dt * 0.25);
      const k = m.t / m.life;
      const tw = 0.6 + 0.4 * Math.sin(m.t * 6 + m.tw * 4);
      ctx.globalAlpha = Math.min(1, m.t / 0.3) * (1 - k) * tw;
      const s = m.size * 3;
      ctx.setTransform(d, 0, 0, d, 0, 0);
      ctx.drawImage(this.pollen, m.x - s, m.y - s, s * 2, s * 2);
    }

    /* petals */
    ctx.globalCompositeOperation = "source-over";
    for (const P of this.petals) {
      const u = (t - P.launch) / P.dur;
      if (u <= 0) continue;
      let x: number;
      let y: number;
      let rot: number;
      let wf: number; // the petal's width as it tumbles (cos of its flip)
      let alpha = 1;
      let sc = 1;
      if (u < 1) {
        const e = easeOut(u);
        const ie = 1 - e;
        x = ie * ie * ie * P.x0 + 3 * ie * ie * e * P.x1 + 3 * ie * e * e * P.x2 + e * e * e * P.x3;
        y = ie * ie * ie * P.y0 + 3 * ie * ie * e * P.y1 + 3 * ie * e * e * P.y2 + e * e * e * P.y3;
        rot = P.rot + P.spin * Math.pow(ie, 1.5);
        wf = Math.cos(P.flip + P.flipSpin * Math.pow(ie, 1.3));
        alpha = Math.min(1, u / 0.12);
        sc = lerp(1.35, 1, e);
      } else {
        const rest = t - P.launch - P.dur;
        const settle = Math.exp(-rest * 6) * Math.sin(rest * 14);
        x = P.x3;
        y = P.y3;
        rot = P.rot + 0.18 * settle;
        wf = Math.cos(P.flip + 0.25 * settle);
        if (t > P.fade) {
          const m = (t - P.fade) / (P.drift ? 2.4 : MELT);
          if (m >= 1) continue;
          if (P.drift) {
            const ft = t - P.fade;
            x += P.vx * ft + Math.sin(ft * 2.2 + P.rot) * 6;
            y += P.vy * ft;
            rot += ft * 0.8;
            wf = Math.cos(P.flip + ft * 2.4);
            alpha = 1 - m;
          } else {
            alpha = 1 - m * m;
            sc = 1 - 0.35 * m;
          }
        }
      }
      if (alpha <= 0.01) continue;
      const L = P.len * sc;
      const W = L * 0.42 * Math.max(0.12, Math.abs(wf));
      const c = Math.cos(rot);
      const s = Math.sin(rot);
      ctx.globalAlpha = alpha * (0.72 + 0.28 * Math.abs(wf));
      ctx.setTransform(c * d, s * d, -s * d, c * d, x * d, y * d);
      ctx.drawImage(this.sprites[P.sprite], -L / 2, -W / 2, L, W);
    }
    ctx.globalAlpha = 1;
  }

  private addWisp(L: Letter, delay: number) {
    const r = this.r;
    const p = L.top[Math.floor(r() * L.top.length)] ?? { x: L.cx, y: L.cy };
    this.wisps.push({
      t: -delay,
      life: lerp(3.2, 4.6, r()),
      x: p.x,
      y: p.y,
      vy: -lerp(16, 30, r()) * (L.size / 90),
      amp: lerp(5, 11, r()) * (L.size / 90),
      freq: lerp(1.1, 1.9, r()),
      phase: r() * 6.28,
      width: lerp(4, 7, r()) * (L.size / 90),
      tint: r() < 0.35 ? 1 : 0,
      pts: [],
      acc: 0,
    });
  }

  private addMote(x: number, y: number, burst: boolean) {
    const r = this.r;
    this.motes.push({
      t: 0,
      life: lerp(2.6, 5.2, r()),
      x,
      y,
      vx: (r() - 0.5) * (burst ? 30 : 12),
      vy: -lerp(burst ? 18 : 8, burst ? 42 : 20, r()),
      size: lerp(1, 2.4, r()),
      tw: r() * 6.28,
    });
  }
}
