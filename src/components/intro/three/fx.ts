import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, Vector2 } from "three";
import { rng } from "../timeline";

/**
 * Floating light, moved entirely on the GPU.
 *
 * - motes: thousands of drifting sparks and soft bokeh discs that fill the
 *   air, cool and silvery at night, gold and rose at sunrise. They part
 *   around the cursor.
 * - vortex: a slow golden spiral of pollen rising round the flower once it
 *   has bloomed.
 */
function attributes(count: number, seed: number) {
  const r = rng(seed);
  const pos = new Float32Array(count * 3);
  const rnd = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    pos.set([r(), r(), r()], i * 3);
    rnd.set([r(), r(), r(), r()], i * 4);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("rnd", new BufferAttribute(rnd, 4));
  return g;
}

const SPARK_FRAGMENT = /* glsl */ `
  uniform float uAlpha;
  varying vec3 vCol;
  varying float vA;
  varying float vSize;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    if (d > 1.0) discard;
    // small points are sparks; large ones are out-of-focus bokeh with a bright rim
    float spark = exp(-d * d * 6.0) + 0.8 * exp(-d * d * 40.0);
    float disc = smoothstep(1.0, 0.86, d) * (0.45 + 0.55 * smoothstep(0.55, 0.92, d));
    float b = smoothstep(10.0, 26.0, vSize);
    float a = mix(spark, disc * 0.55, b);
    gl_FragColor = vec4(vCol * a * vA * uAlpha, 1.0);
  }`;

export function createFx(low: boolean) {
  const moteCount = low ? 1100 : 2800;
  const vortexCount = low ? 450 : 1100;

  const motes = new Points(
    attributes(moteCount, 7),
    new ShaderMaterial({
      name: "Motes",
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAlpha: { value: 1 },
        uScale: { value: 1 },
        uDawn: { value: 0 },
        uPointer: { value: new Vector2(9, 9) },
        uAspect: { value: 1 },
      },
      vertexShader: /* glsl */ `
        attribute vec4 rnd;
        uniform float uTime;
        uniform float uScale;
        uniform float uDawn;
        uniform vec2 uPointer;
        uniform float uAspect;
        varying vec3 vCol;
        varying float vA;
        varying float vSize;
        void main() {
          float t = uTime;
          // a box of air round the flower, 20 m wide and 6 m tall, rising and wrapping
          vec3 p = vec3(position.x * 20.0 - 10.0, 0.0, position.z * 20.0 - 10.0);
          p.y = mod(position.y * 6.0 + t * (0.05 + rnd.x * 0.12), 6.0) - 0.2;
          p.x += sin(t * (0.15 + rnd.y * 0.2) + rnd.z * 30.0) * 0.7;
          p.z += cos(t * (0.12 + rnd.w * 0.2) + rnd.x * 20.0) * 0.7;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          vec4 clip = projectionMatrix * mv;
          // part around the cursor
          vec2 ndc = clip.xy / clip.w;
          vec2 dv = (ndc - uPointer) * vec2(uAspect, 1.0);
          float dl = length(dv);
          ndc += (dv / max(dl, 1e-3)) / vec2(uAspect, 1.0) * 0.12 * exp(-dl * dl * 14.0);
          clip.xy = ndc * clip.w;
          gl_Position = clip;
          float fade = smoothstep(-0.2, 0.4, p.y) * (1.0 - smoothstep(4.8, 5.8, p.y));
          float tw = 0.4 + 0.6 * pow(0.5 + 0.5 * sin(t * (0.9 + rnd.y * 2.4) + rnd.w * 50.0), 3.0);
          vec3 night = mix(vec3(0.55, 0.75, 1.3), vec3(0.85, 0.5, 1.4), rnd.z);
          vec3 day = rnd.z < 0.62 ? vec3(1.6, 0.95, 0.38) : rnd.z < 0.86 ? vec3(1.5, 0.38, 0.62) : vec3(1.4, 1.25, 1.0);
          vCol = mix(night, day, uDawn);
          float size = (0.012 + rnd.w * rnd.w * 0.05) * 900.0 * uScale / max(0.15, -mv.z);
          vSize = size / uScale;
          gl_PointSize = -mv.z < 0.12 ? 0.0 : min(size, 90.0 * uScale);
          vA = fade * tw * smoothstep(0.12, 0.6, -mv.z) / (1.0 + max(0.0, vSize - 14.0) * 0.06);
        }`,
      fragmentShader: SPARK_FRAGMENT,
    }),
  );

  const vortex = new Points(
    attributes(vortexCount, 8),
    new ShaderMaterial({
      name: "Vortex",
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 }, uScale: { value: 1 }, uTop: { value: 1.8 } },
      vertexShader: /* glsl */ `
        attribute vec4 rnd;
        uniform float uTime;
        uniform float uScale;
        uniform float uTop;
        varying vec3 vCol;
        varying float vA;
        varying float vSize;
        void main() {
          float t = uTime;
          float h = mod(position.y * 3.2 + t * (0.07 + rnd.y * 0.08), 3.2);
          float rad = 0.22 + position.x * 0.75 + h * 0.12;
          float ang = position.z * 6.2832 + t * (0.18 + rnd.x * 0.22) + h * 1.6;
          vec3 p = vec3(cos(ang) * rad, h, sin(ang) * rad);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          float fade = smoothstep(0.0, 0.5, h) * (1.0 - smoothstep(2.4, 3.2, h));
          float tw = 0.5 + 0.5 * sin(t * (2.0 + rnd.w * 4.0) + rnd.z * 60.0);
          vCol = rnd.z < 0.75 ? vec3(1.8, 1.05, 0.35) : vec3(1.6, 0.45, 0.8);
          float size = (0.008 + rnd.w * 0.012) * 900.0 * uScale / max(0.15, -mv.z);
          vSize = 4.0;
          gl_PointSize = min(size, 14.0 * uScale);
          vA = fade * (0.35 + 0.65 * tw);
        }`,
      fragmentShader: SPARK_FRAGMENT,
    }),
  );

  motes.frustumCulled = vortex.frustumCulled = false;
  const mm = motes.material as ShaderMaterial;
  const vm = vortex.material as ShaderMaterial;
  return {
    motes,
    vortex,
    update(o: { time: number; dawn: number; motes: number; vortex: number; pixelRatio: number; pointer: Vector2; aspect: number }) {
      mm.uniforms.uTime.value = o.time;
      mm.uniforms.uAlpha.value = o.motes;
      mm.uniforms.uDawn.value = o.dawn;
      mm.uniforms.uScale.value = o.pixelRatio;
      mm.uniforms.uPointer.value.copy(o.pointer);
      mm.uniforms.uAspect.value = o.aspect;
      vm.uniforms.uTime.value = o.time;
      vm.uniforms.uAlpha.value = o.vortex;
      vm.uniforms.uScale.value = o.pixelRatio;
      motes.visible = o.motes > 0.01;
      vortex.visible = o.vortex > 0.01;
    },
    dispose() {
      for (const pts of [motes, vortex]) {
        pts.geometry.dispose();
        (pts.material as ShaderMaterial).dispose();
      }
    },
  };
}
