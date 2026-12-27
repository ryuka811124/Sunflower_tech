/**
 * Sunrise intro — the timeline.
 *
 * Everything in the intro is a pure function of one number, the scroll
 * progress p (0 → 1). The DOM overlay and the Three.js world both read the
 * same values from here, so text and 3D can never drift apart.
 */

export const GOLDEN_ANGLE = Math.PI * (3 - Math.sqrt(5)); // 137.508°
export const SEED_COUNT = 610; // a Fibonacci number, like the real flower head
export const CHAPTERS = 4;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const smooth = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};

/** Piecewise track with smooth easing between keyframes. */
export function track(p: number, frames: [number, number][]) {
  if (p <= frames[0][0]) return frames[0][1];
  for (let i = 1; i < frames.length; i++) {
    const [p1, v1] = frames[i];
    if (p <= p1) {
      const [p0, v0] = frames[i - 1];
      return lerp(v0, v1, smooth(p0, p1, p));
    }
  }
  return frames[frames.length - 1][1];
}

export const OPENING_END = 0.08;
export const BLOOM_START = 0.76;
export const FV_START = 0.88;
/** The seed erupts into light here (scrolling forward), on its own clock. */
export const IGNITE_P = 0.05;
/** The bud bursts open here, on its own clock, so the moment always plays at full speed. */
export const BURST_P = 0.765;
/** The wordmark strikes in, letter by letter, once the first view has arrived. */
export const WORDMARK_P = 0.95;

export function chapterWindow(k: number): [number, number] {
  const s = OPENING_END + 0.17 * k;
  return [s, s + 0.17];
}

export interface PanelState {
  visible: boolean;
  opacity: number;
  y: number; // px
  rot: number; // deg, rotateZ
  open0: number; // fold angle for the top band (deg, 0 = flat)
  open2: number; // fold angle for the bottom band
}

export function panelState(p: number, k: number): PanelState {
  const [s, e] = chapterWindow(k);
  const t = (p - s) / (e - s);
  if (t <= 0 || t >= 1) return { visible: false, opacity: 0, y: 0, rot: 0, open0: -178, open2: 178 };
  const appear = smooth(0, 0.1, t);
  const leave = smooth(0.9, 1, t);
  const openness = Math.min(smooth(0.08, 0.34, t), 1 - smooth(0.72, 0.9, t));
  return {
    visible: true,
    opacity: appear * (1 - leave),
    y: (1 - appear) * 48 - leave * 64,
    rot: (1 - appear) * -5 + leave * 4,
    open0: -178 * (1 - smooth(0, 0.62, openness)),
    open2: 178 * (1 - smooth(0.38, 1, openness)),
  };
}

export interface SceneState {
  night: number; // 1 = deep night, 0 = morning
  sunElevation: number; // degrees above the horizon
  skyTop: string; // CSS fallback / loading sky
  skyBottom: string;
  seeds: number; // fractional visible seeds
  stem: number; // 0..1 stem growth
  head: number; // 0..1 head growth
  leaves: number;
  uplight: number; // the light rising from under the water to the seed
  lattice: number; // the golden-angle blueprint round the bud
  angleGuide: number;
  charge: number; // 0..1 the bud gathering light before it bursts
  faceViewer: number; // 0 = the head follows the sun, 1 = it turns to the visitor
  openingAlpha: number;
  bloomCaption: number;
  marqueeAlpha: number;
  fv: number;
  chapter: number; // 0 = opening, 1..4 = chapters, 5 = bloom/first view
  minutes: number; // story clock, minutes after midnight
}

export const SUNRISE_MIN = 6 * 60 + 12; // 06:12 — the clock the intro counts toward
const START_MIN = 4 * 60 + 30; // 04:30

const mixHex = (a: string, b: string, t: number) => {
  const pa = parseInt(a.slice(1), 16);
  const pb = parseInt(b.slice(1), 16);
  const ch = (n: number, s: number) => (n >> s) & 255;
  const m = (s: number) => Math.round(lerp(ch(pa, s), ch(pb, s), t));
  return `rgb(${m(16)},${m(8)},${m(0)})`;
};

export function scene(p: number): SceneState {
  const night = 1 - smooth(0.3, 0.82, p);
  const chapter =
    p < OPENING_END ? 0 : p >= BLOOM_START ? 5 : 1 + Math.min(CHAPTERS - 1, Math.floor((p - OPENING_END) / 0.17));
  const dawn = smooth(0.2, 0.95, p);
  return {
    night,
    // The sun climbs from deep below the horizon (astronomical night) to just above it.
    sunElevation: track(p, [
      [0, -14],
      [0.3, -9],
      [0.6, -3.5],
      [0.8, 0.6],
      [0.92, 4.2],
      [1, 5.2],
    ]),
    skyTop: mixHex("#04030f", "#1a0b3d", dawn),
    skyBottom: mixHex("#120a2e", "#e2533a", dawn),
    seeds: SEED_COUNT * Math.pow(clamp((p - OPENING_END) / (BLOOM_START - OPENING_END)), 2.1),
    stem: smooth(OPENING_END, 0.34, p),
    head: smooth(0.12, 0.46, p),
    leaves: smooth(0.2, 0.4, p),
    uplight: 1 - smooth(0.03, 0.062, p),
    lattice: smooth(0.43, 0.47, p) * (1 - smooth(0.57, 0.61, p)),
    angleGuide: smooth(0.46, 0.5, p) * (1 - smooth(0.55, 0.59, p)),
    charge: smooth(0.62, 0.76, p),
    faceViewer: smooth(0.75, 0.86, p),
    openingAlpha: 1 - smooth(0.025, 0.065, p),
    bloomCaption: smooth(0.765, 0.79, p) * (1 - smooth(0.85, 0.875, p)),
    marqueeAlpha: 1 - smooth(0.8, 0.86, p),
    fv: smooth(FV_START, 0.985, p),
    chapter,
    minutes: lerp(START_MIN, SUNRISE_MIN, clamp(p / 0.92)),
  };
}

export const fmtClock = (m: number) => {
  const mm = Math.floor(m);
  return `${String(Math.floor(mm / 60)).padStart(2, "0")}:${String(mm % 60).padStart(2, "0")}`;
};

/** Deterministic random numbers, so the field looks the same on every visit. */
export function rng(seed: number) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
