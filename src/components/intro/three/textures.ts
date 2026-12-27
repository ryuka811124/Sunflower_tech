import { CanvasTexture, SRGBColorSpace, type Texture } from "three";
import { rng } from "../timeline";

/**
 * Every texture is painted procedurally on a canvas at start-up: no image
 * downloads, and the look stays editable in code.
 */

function canvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return [c, c.getContext("2d")!] as const;
}

function tex(c: HTMLCanvasElement, srgb = true): Texture {
  const t = new CanvasTexture(c);
  if (srgb) t.colorSpace = SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Petal: molten orange base, saturated gold body, a luminous pale tip and fine bright veins. */
export function petalTexture() {
  const [c, g] = canvas(128, 512);
  const grad = g.createLinearGradient(0, 512, 0, 0); // v=0 (base) at the bottom of the canvas
  grad.addColorStop(0, "#c2240a");
  grad.addColorStop(0.12, "#ff5a0a");
  grad.addColorStop(0.36, "#ff9d0d");
  grad.addColorStop(0.72, "#ffc83a");
  grad.addColorStop(1, "#fff0b8");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 512);
  const r = rng(3);
  // longitudinal veins
  for (let i = 0; i < 15; i++) {
    const x = 8 + (i / 14) * 112 + (r() - 0.5) * 4;
    g.strokeStyle = `rgba(255,236,170,${0.12 + r() * 0.16})`;
    g.lineWidth = 0.8 + r() * 1.2;
    g.beginPath();
    g.moveTo(64 + (x - 64) * 0.25, 512);
    g.quadraticCurveTo(x, 300, 64 + (x - 64) * 0.7, 10);
    g.stroke();
  }
  // soft mottling
  for (let i = 0; i < 400; i++) {
    g.fillStyle = `rgba(255,${200 + r() * 55},${60 + r() * 80},${r() * 0.07})`;
    g.beginPath();
    g.arc(r() * 128, r() * 512, 2 + r() * 8, 0, Math.PI * 2);
    g.fill();
  }
  return tex(c);
}

/** Green bract (the pointed leaflets behind the petals). */
export function bractTexture() {
  const [c, g] = canvas(64, 256);
  const grad = g.createLinearGradient(0, 256, 0, 0);
  grad.addColorStop(0, "#06331f");
  grad.addColorStop(0.6, "#0f6b3e");
  grad.addColorStop(1, "#3fbf6e");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 256);
  g.strokeStyle = "rgba(255,214,120,0.55)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(32, 256);
  g.lineTo(32, 0);
  g.stroke();
  return tex(c);
}

/**
 * Sunflower leaf, painted lying along +u (base → tip) with an alpha cut-out:
 * a short petiole, then a broad heart-shaped, toothed blade with net veins.
 * The left-most strip (u < 0.12) is the solid petiole.
 */
export function leafTexture() {
  const W = 512;
  const H = 256;
  const [c, g] = canvas(W, H);
  const r = rng(11);
  const mid = H / 2;
  const blade0 = W * 0.12;
  const len = W - blade0 - 6;
  const half = (t: number) => {
    // t: 0 at blade base → 1 at tip; heart lobes near the base, pointed tip
    const body = Math.pow(Math.sin(Math.PI * Math.min(1, t * 0.95 + 0.05)), 0.85);
    const lobe = Math.exp(-Math.pow((t - 0.12) / 0.12, 2)) * 0.18;
    return (H * 0.47) * Math.min(1, body * (1 - 0.35 * t) + lobe);
  };
  const edge = (t: number, side: number) => {
    const teeth = 1 + 0.035 * Math.max(0, Math.sin(t * 90)) - 0.02;
    return mid + side * half(t) * teeth;
  };
  // blade
  g.beginPath();
  g.moveTo(blade0, mid);
  for (let i = 0; i <= 120; i++) {
    const t = i / 120;
    g.lineTo(blade0 + t * len, edge(t, -1));
  }
  for (let i = 120; i >= 0; i--) {
    const t = i / 120;
    g.lineTo(blade0 + t * len, edge(t, 1));
  }
  g.closePath();
  const grad = g.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, "#04301d");
  grad.addColorStop(0.5, "#0b5a35");
  grad.addColorStop(1, "#05301d");
  g.fillStyle = grad;
  g.fill();
  g.save();
  g.clip();
  // mottled surface
  for (let i = 0; i < 1600; i++) {
    const l = r();
    g.fillStyle = l > 0.5 ? `rgba(60,200,140,${r() * 0.07})` : `rgba(0,20,12,${r() * 0.1})`;
    g.beginPath();
    g.arc(r() * W, r() * H, 1 + r() * 5, 0, Math.PI * 2);
    g.fill();
  }
  // lateral veins
  g.strokeStyle = "rgba(255,206,110,0.55)";
  for (let k = 0; k < 7; k++) {
    const t0 = 0.06 + k * 0.12;
    for (const side of [-1, 1]) {
      g.lineWidth = 2.2 - k * 0.2;
      g.beginPath();
      g.moveTo(blade0 + t0 * len, mid);
      g.quadraticCurveTo(
        blade0 + (t0 + 0.12) * len,
        mid + side * half(t0 + 0.1) * 0.55,
        blade0 + (t0 + 0.3) * len,
        mid + side * half(Math.min(1, t0 + 0.3)) * 0.9,
      );
      g.stroke();
    }
  }
  // fine net veins
  g.strokeStyle = "rgba(120,255,190,0.12)";
  g.lineWidth = 0.7;
  for (let i = 0; i < 260; i++) {
    const x = r() * W;
    const y = r() * H;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + (r() - 0.5) * 18, y + (r() - 0.5) * 18);
    g.stroke();
  }
  g.restore();
  // midrib + petiole
  g.strokeStyle = "#ffd27a";
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, mid);
  g.lineTo(blade0 + len * 0.96, mid);
  g.stroke();
  g.fillStyle = "#0f6b3e";
  g.fillRect(0, mid - 9, blade0 + 4, 18);
  return tex(c);
}

/** Black-and-white striped husk of a sunflower seed. */
export function seedHuskTexture() {
  const [c, g] = canvas(256, 64);
  g.fillStyle = "#16120f";
  g.fillRect(0, 0, 256, 64);
  const r = rng(5);
  for (let i = 0; i < 9; i++) {
    const y = 4 + i * 7 + r() * 2;
    g.strokeStyle = `rgba(225,220,205,${0.55 + r() * 0.3})`;
    g.lineWidth = 1.5 + r() * 1.5;
    g.beginPath();
    g.moveTo(0, y);
    g.bezierCurveTo(80, y + (r() - 0.5) * 6, 170, y + (r() - 0.5) * 6, 256, y);
    g.stroke();
  }
  return tex(c);
}

/** Soft round sprite for glows, fireflies and pollen. */
export function glowTexture() {
  const [c, g] = canvas(64, 64);
  const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, "rgba(255,255,255,1)");
  gr.addColorStop(0.25, "rgba(255,255,255,0.55)");
  gr.addColorStop(1, "rgba(255,255,255,0)");
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  return tex(c, false);
}

/** Text label used for the 137.508° annotation in the macro shot. */
export function labelTexture(text: string, font: string) {
  const [c, g] = canvas(512, 128);
  g.font = `500 64px ${font}`;
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#ffe29a";
  g.shadowColor = "rgba(0,0,0,0.6)";
  g.shadowBlur = 10;
  g.fillText(text, 256, 64);
  return tex(c);
}
