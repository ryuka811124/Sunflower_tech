import { CanvasTexture, RepeatWrapping, SRGBColorSpace, type Texture } from "three";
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

/** Ray-floret (petal) colour: amber base, saturated yellow body, paler tip, fine veins. */
export function petalTexture() {
  const [c, g] = canvas(128, 512);
  const grad = g.createLinearGradient(0, 512, 0, 0); // v=0 (base) at the bottom of the canvas
  grad.addColorStop(0, "#9a4f06");
  grad.addColorStop(0.1, "#d98307");
  grad.addColorStop(0.32, "#f3b10c");
  grad.addColorStop(0.75, "#fcc824");
  grad.addColorStop(1, "#ffd95c");
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 512);
  const r = rng(3);
  // longitudinal veins
  for (let i = 0; i < 15; i++) {
    const x = 8 + (i / 14) * 112 + (r() - 0.5) * 4;
    g.strokeStyle = `rgba(150,75,0,${0.1 + r() * 0.12})`;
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
  grad.addColorStop(0, "#35552a");
  grad.addColorStop(0.6, "#55883a");
  grad.addColorStop(1, "#7aa64a");
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 256);
  g.strokeStyle = "rgba(20,40,10,0.35)";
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
 * The left-most strip (u < 0.12) is the solid petiole and doubles as the
 * stem colour for the field plants.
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
  grad.addColorStop(0, "#36612a");
  grad.addColorStop(0.5, "#467a33");
  grad.addColorStop(1, "#2f5524");
  g.fillStyle = grad;
  g.fill();
  g.save();
  g.clip();
  // mottled surface
  for (let i = 0; i < 1600; i++) {
    const l = r();
    g.fillStyle = l > 0.5 ? `rgba(120,160,70,${r() * 0.08})` : `rgba(10,30,10,${r() * 0.1})`;
    g.beginPath();
    g.arc(r() * W, r() * H, 1 + r() * 5, 0, Math.PI * 2);
    g.fill();
  }
  // lateral veins
  g.strokeStyle = "rgba(160,200,110,0.32)";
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
  g.strokeStyle = "rgba(20,45,15,0.18)";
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
  g.strokeStyle = "#8fb35d";
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(0, mid);
  g.lineTo(blade0 + len * 0.96, mid);
  g.stroke();
  g.fillStyle = "#4e7a33";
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

/**
 * Ground seen from afar: green with small yellow blobs, which the mipmaps
 * blend into the gold-green of a sunflower field towards the horizon.
 */
export function fieldGroundTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = "#2c3f1c";
  g.fillRect(0, 0, 256, 256);
  const r = rng(21);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = `rgba(${30 + r() * 40},${55 + r() * 50},${18 + r() * 20},0.6)`;
    g.beginPath();
    g.arc(r() * 256, r() * 256, 2 + r() * 6, 0, Math.PI * 2);
    g.fill();
  }
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = (col + 0.5 + (r() - 0.5) * 0.5) * 64;
      const y = (row + 0.5 + (r() - 0.5) * 0.5) * 64;
      const rad = 15 + r() * 6;
      const gr = g.createRadialGradient(x, y, 0, x, y, rad);
      gr.addColorStop(0, "#3a2210");
      gr.addColorStop(0.35, "#3a2210");
      gr.addColorStop(0.42, "#f0b414");
      gr.addColorStop(0.95, "#e7a612");
      gr.addColorStop(1, "rgba(231,166,18,0)");
      g.fillStyle = gr;
      g.beginPath();
      g.arc(x, y, rad, 0, Math.PI * 2);
      g.fill();
    }
  }
  const t = tex(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Close-range ground: grass and soil. */
export function nearGroundTexture() {
  const [c, g] = canvas(512, 512);
  g.fillStyle = "#33451f";
  g.fillRect(0, 0, 512, 512);
  const r = rng(31);
  for (let i = 0; i < 5000; i++) {
    const soil = r() < 0.18;
    g.fillStyle = soil
      ? `rgba(${70 + r() * 30},${52 + r() * 20},${32 + r() * 12},0.5)`
      : `rgba(${40 + r() * 50},${62 + r() * 60},${20 + r() * 25},0.55)`;
    const x = r() * 512;
    const y = r() * 512;
    g.fillRect(x, y, 1 + r() * 3, 3 + r() * 9);
  }
  const t = tex(c);
  t.wrapS = t.wrapT = RepeatWrapping;
  return t;
}

/** Alpha mask: an irregular disc with a soft edge (bare soil around the seed). */
export function softDiscTexture() {
  const [c, g] = canvas(128, 128);
  const r = rng(61);
  g.fillStyle = "#000";
  g.fillRect(0, 0, 128, 128);
  for (let i = 0; i < 260; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.pow(r(), 0.8) * 48;
    const gr = g.createRadialGradient(64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 0, 64 + Math.cos(a) * d, 64 + Math.sin(a) * d, 10 + r() * 10);
    gr.addColorStop(0, `rgba(255,255,255,${0.12 + r() * 0.12})`);
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
  }
  return tex(c, false);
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
