import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Group,
  LineSegments,
  Points,
  ShaderMaterial,
  Sprite,
  SpriteMaterial,
} from "three";
import { GOLDEN_ANGLE } from "../timeline";
import { labelTexture } from "./textures";

/**
 * The "137.5°" chapter: a holographic blueprint that floats round the bud.
 * 233 points at the golden angle, the 13 and 21 spirals that join them,
 * measuring rings and ticks, and the angle itself, marked out. It draws
 * itself outward from the stem, and a pulse of light runs through it.
 */
const R = 0.78;
const N = 233;

export function createBlueprint(monoFont: string) {
  const group = new Group();
  const pts: [number, number][] = [];
  for (let i = 0; i < N; i++) {
    const r = R * Math.sqrt((i + 0.5) / N);
    const a = i * GOLDEN_ANGLE;
    pts.push([r * Math.cos(a), r * Math.sin(a)]);
  }

  const lines: number[] = [];
  const lineR: number[] = [];
  const lineK: number[] = []; // 0 spiral, 1 ring/tick, 2 angle
  const seg = (x0: number, z0: number, x1: number, z1: number, kind: number) => {
    lines.push(x0, 0, z0, x1, 0, z1);
    lineR.push(Math.hypot(x0, z0) / R, Math.hypot(x1, z1) / R);
    lineK.push(kind, kind);
  };
  // parastichies: every point joined to its 13th and 21st neighbour
  for (const step of [13, 21]) {
    for (let i = 0; i + step < N; i++) seg(pts[i][0], pts[i][1], pts[i + step][0], pts[i + step][1], 0);
  }
  // measuring rings
  for (const rr of [0.36, 0.62, 1.0, 1.08]) {
    const S = 96;
    for (let j = 0; j < S; j++) {
      const a0 = (j / S) * Math.PI * 2;
      const a1 = ((j + 1) / S) * Math.PI * 2;
      seg(Math.cos(a0) * R * rr, Math.sin(a0) * R * rr, Math.cos(a1) * R * rr, Math.sin(a1) * R * rr, 1);
    }
  }
  // ticks round the rim, every 2.5°, longer every 10th
  for (let j = 0; j < 144; j++) {
    const a = (j / 144) * Math.PI * 2;
    const r1 = R * (j % 12 === 0 ? 1.16 : 1.11);
    seg(Math.cos(a) * R * 1.08, Math.sin(a) * R * 1.08, Math.cos(a) * r1, Math.sin(a) * r1, 1);
  }
  // the golden angle: two rays and an arc between them
  const g0 = 0;
  const g1 = GOLDEN_ANGLE;
  seg(0, 0, Math.cos(g0) * R * 1.2, Math.sin(g0) * R * 1.2, 2);
  seg(0, 0, Math.cos(g1) * R * 1.2, Math.sin(g1) * R * 1.2, 2);
  for (let j = 0; j < 40; j++) {
    const a0 = g0 + ((g1 - g0) * j) / 40;
    const a1 = g0 + ((g1 - g0) * (j + 1)) / 40;
    seg(Math.cos(a0) * R * 0.3, Math.sin(a0) * R * 0.3, Math.cos(a1) * R * 0.3, Math.sin(a1) * R * 0.3, 2);
  }

  const lineGeo = new BufferGeometry();
  lineGeo.setAttribute("position", new BufferAttribute(new Float32Array(lines), 3));
  lineGeo.setAttribute("aR", new BufferAttribute(new Float32Array(lineR), 1));
  lineGeo.setAttribute("aK", new BufferAttribute(new Float32Array(lineK), 1));
  const uniforms = { uReveal: { value: 0 }, uAlpha: { value: 0 }, uAngle: { value: 0 }, uTime: { value: 0 }, uScale: { value: 1 } };
  const lineMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aR;
      attribute float aK;
      uniform float uReveal;
      uniform float uTime;
      uniform float uAngle;
      varying float vA;
      varying vec3 vCol;
      void main() {
        float on = smoothstep(uReveal, uReveal - 0.12, aR);
        float pulse = exp(-pow((aR - fract(uTime * 0.32) * 1.3) * 7.0, 2.0));
        vec3 gold = vec3(2.2, 1.35, 0.5);
        vec3 pale = vec3(1.6, 1.5, 1.3);
        vCol = aK < 0.5 ? gold : aK < 1.5 ? pale * 0.55 : vec3(3.0, 2.2, 1.0);
        vA = on * (aK < 1.5 ? 0.3 + 0.9 * pulse : uAngle * 1.2);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      varying float vA;
      varying vec3 vCol;
      void main() { gl_FragColor = vec4(vCol * vA * uAlpha, 1.0); }`,
  });
  const lineMesh = new LineSegments(lineGeo, lineMat);
  lineMesh.frustumCulled = false;
  group.add(lineMesh);

  const ptGeo = new BufferGeometry();
  const pp = new Float32Array(N * 3);
  const pr = new Float32Array(N);
  pts.forEach(([x, z], i) => {
    pp.set([x, 0, z], i * 3);
    pr[i] = Math.hypot(x, z) / R;
  });
  ptGeo.setAttribute("position", new BufferAttribute(pp, 3));
  ptGeo.setAttribute("aR", new BufferAttribute(pr, 1));
  const ptMat = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms,
    vertexShader: /* glsl */ `
      attribute float aR;
      uniform float uReveal;
      uniform float uTime;
      uniform float uScale;
      varying float vA;
      void main() {
        float on = smoothstep(uReveal, uReveal - 0.06, aR);
        float pulse = exp(-pow((aR - fract(uTime * 0.32) * 1.3) * 7.0, 2.0));
        vA = on * (0.7 + 1.6 * pulse);
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp(9.0 * uScale / max(0.2, -mv.z), 1.5, 10.0 * uScale);
      }`,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        if (d > 1.0) discard;
        gl_FragColor = vec4(vec3(3.0, 2.2, 1.1) * (exp(-d * d * 6.0) + 0.5 * exp(-d * d * 40.0)) * vA * uAlpha, 1.0);
      }`,
  });
  const points = new Points(ptGeo, ptMat);
  points.frustumCulled = false;
  group.add(points);

  const label = new Sprite(new SpriteMaterial({ map: labelTexture("137.508°", monoFont), transparent: true, depthWrite: false, opacity: 0 }));
  const la = GOLDEN_ANGLE / 2;
  label.position.set(Math.cos(la) * R * 0.46, 0.03, Math.sin(la) * R * 0.46);
  label.scale.set(0.2, 0.05, 1);
  group.add(label);

  return {
    group,
    update(o: { time: number; amount: number; angle: number; pixelRatio: number; x: number; y: number; z: number }) {
      group.visible = o.amount > 0.005;
      if (!group.visible) return;
      group.position.set(o.x, o.y, o.z);
      uniforms.uReveal.value = 1.25 * Math.min(1, o.amount * 1.4);
      uniforms.uAlpha.value = o.amount;
      uniforms.uAngle.value = o.angle;
      uniforms.uTime.value = o.time;
      uniforms.uScale.value = o.pixelRatio;
      group.rotation.y = -o.time * 0.03;
      label.material.opacity = o.angle;
      label.visible = o.angle > 0.01;
    },
    dispose() {
      lineGeo.dispose();
      lineMat.dispose();
      ptGeo.dispose();
      ptMat.dispose();
      label.material.map?.dispose();
      label.material.dispose();
    },
  };
}
