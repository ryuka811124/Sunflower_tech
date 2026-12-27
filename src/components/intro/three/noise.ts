/** Small 2D value noise + fBm, deterministic (used for terrain and placement). */

const hash = (x: number, y: number) => {
  let h = (x * 374761393 + y * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

export function noise2(x: number, y: number) {
  const xi = Math.floor(x);
  const yi = Math.floor(y);
  const xf = x - xi;
  const yf = y - yi;
  const u = xf * xf * (3 - 2 * xf);
  const v = yf * yf * (3 - 2 * yf);
  const a = hash(xi, yi);
  const b = hash(xi + 1, yi);
  const c = hash(xi, yi + 1);
  const d = hash(xi + 1, yi + 1);
  return (a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v) * 2 - 1;
}

export function fbm(x: number, y: number, octaves = 4) {
  let f = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    f += amp * noise2(x * freq, y * freq);
    freq *= 2.03;
    amp *= 0.5;
  }
  return f;
}

/**
 * Ground height in metres. Flat where the hero flower stands, gentle rolling
 * land across the field, and a low ridge of hills on the far horizon.
 */
export function terrainHeight(x: number, z: number) {
  const r = Math.hypot(x, z);
  const near = 0.12 * fbm(x * 0.15, z * 0.15, 3);
  const rolling = 3.2 * fbm(x * 0.012 + 3.1, z * 0.012 - 1.7, 4) * smoothstep(12, 60, r);
  // low hills all around the horizon
  const a = Math.atan2(x, z);
  const ridge = Math.max(0, r - 190) * 0.07 * (0.7 + 0.6 * fbm(a * 3.0, 7.3, 3)) + 16 * smoothstep(240, 360, r) * (0.55 + 0.9 * fbm(a * 4.0, 2.2, 3));
  return near + rolling + ridge;
}

function smoothstep(a: number, b: number, x: number) {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
}
