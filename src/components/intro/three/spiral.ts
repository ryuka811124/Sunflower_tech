import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial } from "three";
import { GOLDEN_ANGLE, rng } from "../timeline";

/**
 * The whole lake is laid out like a sunflower head: thousands of points of
 * light at the golden angle, spiralling out from the flower. They switch on
 * as the seeds appear, one spiral arm sweeps round, and every few seconds a
 * ring of light runs out to the horizon.
 */
export const SPIRAL_R = 54;
export const spiralCount = (low: boolean) => (low ? 2600 : 5600);

export function spiralPoint(i: number, n: number) {
  const r = SPIRAL_R * Math.sqrt((i + 0.5) / n);
  const a = i * GOLDEN_ANGLE;
  return [r * Math.cos(a), r * Math.sin(a), r] as const;
}

/** Shared by the lights and the meadow: the radius of the ring of light at time t. */
export const WAVE_GLSL = /* glsl */ `
  float lightWave(float r, float t) {
    float front = mod(t * 6.5, 90.0) - 6.0;
    return exp(-pow(r - front, 2.0) / 9.0) * smoothstep(70.0, 20.0, r);
  }
`;

export function createSpiral(low: boolean) {
  const n = spiralCount(low);
  const pos = new Float32Array(n * 3);
  const rnd = new Float32Array(n * 4);
  const idx = new Float32Array(n);
  const r = rng(23);
  for (let i = 0; i < n; i++) {
    const [x, z] = spiralPoint(i, n);
    pos.set([x, 0.012, z], i * 3);
    rnd.set([r(), r(), r(), r()], i * 4);
    idx[i] = i;
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new BufferAttribute(pos, 3));
  geometry.setAttribute("rnd", new BufferAttribute(rnd, 4));
  geometry.setAttribute("aIndex", new BufferAttribute(idx, 1));
  const material = new ShaderMaterial({
    name: "SpiralLights",
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: {
      uTime: { value: 0 },
      uCount: { value: 0 },
      uScale: { value: 1 },
      uAlpha: { value: 1 },
      uDawn: { value: 0 },
      uWave: { value: 0 },
    },
    vertexShader: /* glsl */ `
      ${WAVE_GLSL}
      attribute vec4 rnd;
      attribute float aIndex;
      uniform float uTime;
      uniform float uCount;
      uniform float uScale;
      uniform float uWave;
      uniform float uDawn;
      varying vec3 vCol;
      varying float vA;
      void main() {
        float r = length(position.xz);
        float on = clamp((uCount - aIndex) / 80.0, 0.0, 1.0);
        float tw = 0.45 + 0.55 * pow(0.5 + 0.5 * sin(uTime * (0.7 + rnd.x * 2.2) + rnd.y * 40.0), 2.0);
        // one of the 34 spiral arms lights up at a time, sweeping round
        float arm = mod(aIndex, 34.0);
        float d = abs(mod(arm - uTime * 2.2 + 17.0, 34.0) - 17.0);
        float sweep = exp(-d * d * 0.7) * smoothstep(1.0, 6.0, r);
        float wave = lightWave(r, uTime) * uWave;
        vA = on * (0.35 * tw + 1.3 * sweep + 2.4 * wave);
        vec3 gold = vec3(1.0, 0.62, 0.2);
        vec3 rose = vec3(1.0, 0.24, 0.55);
        vec3 ice = vec3(0.45, 0.6, 1.0);
        vec3 far = mix(ice, rose, uDawn);
        vCol = mix(gold, far, smoothstep(4.0, 40.0, r) * (0.4 + 0.6 * rnd.z));
        vec4 mv = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = clamp((3.0 + rnd.w * 3.0 + wave * 3.0) * uScale * 2.2 / max(0.2, -mv.z), 1.2 * uScale, 26.0 * uScale);
        if (on <= 0.0) gl_PointSize = 0.0;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      varying vec3 vCol;
      varying float vA;
      void main() {
        float d = length(gl_PointCoord - 0.5) * 2.0;
        float core = exp(-d * d * 7.0) + 0.6 * exp(-d * d * 40.0);
        if (d > 1.0) discard;
        gl_FragColor = vec4(vCol * core * vA * uAlpha * 1.6, 1.0);
      }`,
  });
  const points = new Points(geometry, material);
  points.frustumCulled = false;
  return {
    points,
    count: n,
    update(time: number, count: number, dawn: number, wave: number, pixelRatio: number) {
      const u = material.uniforms;
      u.uTime.value = time;
      u.uCount.value = count;
      u.uDawn.value = dawn;
      u.uWave.value = wave;
      u.uScale.value = pixelRatio;
      points.visible = count > 0.5;
    },
    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
