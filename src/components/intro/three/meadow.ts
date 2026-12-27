import {
  BufferAttribute,
  BufferGeometry,
  DoubleSide,
  InstancedBufferAttribute,
  InstancedMesh,
  Matrix4,
  ShaderMaterial,
  Vector3,
} from "three";
import { rng } from "../timeline";
import { atmosphere } from "./atmosphere";
import { SPIRAL_R, WAVE_GLSL, spiralPoint } from "./spiral";

/**
 * A meadow of luminous flowers standing on the lake's spiral. They grow in
 * a wave out from the main flower at sunrise, and in the first view every
 * one of them turns, a moment apart, toward the visitor.
 *
 * Each flower is one instance; petal shape, opening, sway and facing are all
 * computed in the vertex shader, so a whole field costs a single draw call.
 */
const PETALS: [count: number, ring: number][] = [
  [21, 0],
  [13, 1],
];
const PU = 6; // segments along a petal
const PV = 2; // segments across

function flowerGeometry() {
  const pos: number[] = [];
  const part: number[] = [];
  const pet: number[] = [];
  const idx: number[] = [];
  const vert = (x: number, y: number, z: number, p: number, a = 0, u = 0, v = 0, ring = 0) => {
    pos.push(x, y, z);
    part.push(p);
    pet.push(a, u, v, ring);
    return pos.length / 3 - 1;
  };
  // stem: a thin 4-sided tube from y = 0 to 1
  const SEG = 6;
  for (let i = 0; i <= SEG; i++) {
    for (let j = 0; j < 4; j++) {
      const a = (j / 4) * Math.PI * 2;
      vert(Math.cos(a), i / SEG, Math.sin(a), 0);
    }
  }
  for (let i = 0; i < SEG; i++) {
    for (let j = 0; j < 4; j++) {
      const a = i * 4 + j;
      const b = i * 4 + ((j + 1) % 4);
      idx.push(a, b, a + 4, b, b + 4, a + 4);
    }
  }
  // disc: a shallow dome facing +z
  const c0 = vert(0, 0, 0.22, 1);
  const RS = 20;
  for (let j = 0; j < RS; j++) {
    const a = (j / RS) * Math.PI * 2;
    vert(Math.cos(a), Math.sin(a), 0.02, 1);
  }
  for (let j = 0; j < RS; j++) idx.push(c0, c0 + 1 + j, c0 + 1 + ((j + 1) % RS));
  // petals: a grid each; the shader shapes it into a broad, round-tipped petal
  const r = rng(5);
  for (const [count, ring] of PETALS) {
    for (let k = 0; k < count; k++) {
      const a = (k / count) * Math.PI * 2 + ring * (Math.PI / count) + (r() - 0.5) * 0.08;
      const start = pos.length / 3;
      for (let i = 0; i <= PU; i++) {
        for (let j = 0; j <= PV; j++) vert(0, 0, 0, 2, a, i / PU, (j / PV) * 2 - 1, ring);
      }
      for (let i = 0; i < PU; i++) {
        for (let j = 0; j < PV; j++) {
          const q = start + i * (PV + 1) + j;
          idx.push(q, q + 1, q + PV + 1, q + 1, q + PV + 2, q + PV + 1);
        }
      }
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("aPart", new BufferAttribute(new Float32Array(part), 1));
  g.setAttribute("aPetal", new BufferAttribute(new Float32Array(pet), 4));
  g.setIndex(idx);
  return g;
}

export function createMeadow(low: boolean, spiralN: number) {
  const geometry = flowerGeometry();
  const r = rng(77);
  // flowers stand along three arms of the 34-spiral, so the field sweeps across the lake like a galaxy
  const spots: [number, number, number][] = [];
  const arms = low ? [0, 11, 22] : [0, 8, 17, 25];
  for (let i = 0; i < spiralN; i++) {
    if (!arms.includes(i % 34)) continue;
    const [x, z, rad] = spiralPoint(i, spiralN);
    if (rad < 4.4 || rad > SPIRAL_R * 0.94) continue;
    spots.push([x + (r() - 0.5) * 0.25, z + (r() - 0.5) * 0.25, rad]);
  }
  const count = spots.length;
  const inst = new Float32Array(count * 4);
  const material = new ShaderMaterial({
    name: "Meadow",
    side: DoubleSide,
    uniforms: {
      ...atmosphere,
      uGrow: { value: 0 },
      uOpen: { value: 0 },
      uFace: { value: 0 },
      uGlow: { value: 1 },
      uWave: { value: 0 },
      uSunFlat: { value: new Vector3(0, 0, -1) },
    },
    vertexShader: /* glsl */ `
      ${WAVE_GLSL}
      attribute float aPart;
      attribute vec4 aPetal;
      attribute vec4 aInst; // phase, stem height, hue, size
      uniform float uTime;
      uniform float uGrow;
      uniform float uOpen;
      uniform float uFace;
      uniform float uGlow;
      uniform float uWave;
      uniform vec3 uSunFlat;
      varying vec3 vCol;
      varying vec3 vWorld;

      void main() {
        vec3 base = (instanceMatrix * vec4(0.0, 0.0, 0.0, 1.0)).xyz;
        float r = length(base.xz);
        float g = clamp(uGrow * 1.8 - r / ${SPIRAL_R.toFixed(1)} * 0.8, 0.0, 1.0);
        g = g * g * (3.0 - 2.0 * g);
        float H = aInst.y * g;
        float t = uTime;
        vec2 sway = vec2(sin(t * 0.9 + aInst.x * 6.28 + base.x * 0.2), cos(t * 0.73 + aInst.x * 4.0 + base.z * 0.17)) * 0.06 * g;
        vec3 top = base + vec3(sway.x, H, sway.y);

        // face the sun, then (staggered by distance) the visitor
        float f = clamp(uFace * 1.6 - r / ${SPIRAL_R.toFixed(1)} * 0.6 - aInst.x * 0.1, 0.0, 1.0);
        f = f * f * (3.0 - 2.0 * f);
        vec3 toCam = normalize(cameraPosition - top);
        vec3 F = normalize(mix(normalize(uSunFlat + vec3(0.0, 0.32, 0.0)), toCam, f));
        // no two flowers hold their heads quite the same way
        F = normalize(F + vec3(sin(aInst.x * 37.0), cos(aInst.x * 23.0) * 0.6 - 0.15, sin(aInst.x * 51.0)) * 0.32);
        vec3 X = normalize(cross(vec3(0.0, 1.0, 0.0), F));
        vec3 Y = cross(F, X);
        float hs = aInst.w * g;

        float wave = lightWave(r, t) * uWave;
        float pulse = uGlow * (0.75 + 0.25 * sin(t * 1.3 + aInst.x * 20.0)) + wave * 1.8;
        vec3 wp;
        if (aPart < 0.5) {
          float k = position.y;
          wp = base + vec3(position.x * 0.011, k * H, position.z * 0.011) * vec3(aInst.w * 5.0, 1.0, aInst.w * 5.0);
          wp.xz += sway * k * k;
          vCol = mix(vec3(0.004, 0.03, 0.018), vec3(0.05, 0.35, 0.16) * pulse, k * k);
        } else if (aPart < 1.5) {
          vec3 l = position * hs;
          wp = top + X * l.x + Y * l.y + F * l.z;
          float edge = length(position.xy);
          vCol = mix(vec3(0.03, 0.008, 0.003), vec3(1.8, 0.55, 0.08) * pulse, smoothstep(0.7, 1.0, edge));
        } else {
          float a = aPetal.x;
          float u = aPetal.y;
          float v = aPetal.z;
          float ring = aPetal.w;
          float L = ring < 0.5 ? 1.35 : 1.05;
          float tilt = mix(1.3, 0.1 + ring * 0.22 + step(0.82, fract(aInst.x * 7.0)) * 0.7, uOpen * g);
          vec2 rd = vec2(cos(a), sin(a));
          float tipT = max(0.0, (u - 0.62) / 0.38);
          float w = 0.34 * (0.3 + 0.7 * smoothstep(0.0, 0.38, u)) * sqrt(max(0.0, 1.0 - tipT * tipT));
          vec3 dir = vec3(rd * cos(tilt), sin(tilt));
          vec3 side = vec3(-rd.y, rd.x, 0.0);
          vec3 l = vec3(rd * 0.92, 0.0) + dir * (u * L) + side * (v * w);
          l.z += 0.1 * v * v * sin(3.14159 * u);
          l *= hs;
          wp = top + X * l.x + Y * l.y + F * l.z;
          // dark glassy body, light gathered at the edges and the tip: a filigree of gold
          vec3 body = vec3(0.32, 0.06, 0.01);
          vec3 edge = vec3(2.2, 1.15, 0.32);
          if (aInst.z < 0.18) { body = vec3(0.3, 0.02, 0.09); edge = vec3(2.2, 0.5, 1.0); }
          float rim = max(abs(v), smoothstep(0.7, 1.0, u));
          vCol = mix(body * (0.6 + 0.6 * u), edge, rim * rim) * pulse;
        }
        vWorld = wp;
        gl_Position = projectionMatrix * viewMatrix * vec4(wp, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uDawn;
      varying vec3 vCol;
      varying vec3 vWorld;
      void main() {
        float d = length(cameraPosition - vWorld);
        vec3 hz = mix(vec3(0.06, 0.022, 0.15), vec3(1.0, 0.26, 0.15), uDawn);
        vec3 col = mix(vCol, hz, smoothstep(14.0, 70.0, d) * 0.85);
        gl_FragColor = vec4(col, 1.0);
      }`,
  });
  const mesh = new InstancedMesh(geometry, material, count);
  const m = new Matrix4();
  spots.forEach(([x, z], i) => {
    m.makeTranslation(x, 0, z);
    mesh.setMatrixAt(i, m);
    const size = 0.07 + Math.pow(r(), 2) * 0.1;
    inst.set([r(), 0.6 + r() * 0.9, r(), size], i * 4);
  });
  geometry.setAttribute("aInst", new InstancedBufferAttribute(inst, 4));
  mesh.frustumCulled = false;
  return {
    mesh,
    update(grow: number, open: number, face: number, glow: number, wave: number, sunFlat: Vector3) {
      const u = material.uniforms;
      u.uGrow.value = grow;
      u.uOpen.value = open;
      u.uFace.value = face;
      u.uGlow.value = glow;
      u.uWave.value = wave;
      u.uSunFlat.value.copy(sunFlat);
      mesh.visible = grow > 0.002;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
