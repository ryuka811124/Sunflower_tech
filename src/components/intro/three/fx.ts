import { AdditiveBlending, BufferAttribute, BufferGeometry, Points, ShaderMaterial, type Texture } from "three";
import { rng } from "../timeline";

/**
 * Small living things in the air: fireflies before dawn, then pollen and
 * dust catching the first light. Moved entirely on the GPU.
 */
function cloud(count: number, seed: number, box: [number, number, number, number, number, number]) {
  const r = rng(seed);
  const pos = new Float32Array(count * 3);
  const rnd = new Float32Array(count * 4);
  for (let i = 0; i < count; i++) {
    pos.set([box[0] + r() * (box[1] - box[0]), box[2] + r() * (box[3] - box[2]), box[4] + r() * (box[5] - box[4])], i * 3);
    rnd.set([r(), r(), r(), r()], i * 4);
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("rnd", new BufferAttribute(rnd, 4));
  return g;
}

function material(tex: Texture, color: [number, number, number], kind: "firefly" | "dust") {
  return new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: AdditiveBlending,
    uniforms: { uTime: { value: 0 }, uAlpha: { value: 0 }, uMap: { value: tex }, uScale: { value: 1 } },
    vertexShader: /* glsl */ `
      attribute vec4 rnd;
      uniform float uTime;
      uniform float uScale;
      varying float vA;
      void main() {
        vec3 p = position;
        float t = uTime;
        ${
          kind === "firefly"
            ? `p += vec3(sin(t * (0.3 + rnd.x * 0.4) + rnd.y * 30.0), sin(t * (0.5 + rnd.z * 0.5) + rnd.w * 20.0) * 0.4, cos(t * (0.25 + rnd.y * 0.4) + rnd.x * 17.0)) * 0.45;
               vA = pow(max(0.0, sin(t * (0.6 + rnd.z * 0.9) + rnd.w * 50.0)), 5.0);`
            : `p += vec3(sin(t * 0.07 + rnd.x * 20.0) * 0.6, mod(t * (0.015 + rnd.y * 0.03) + rnd.z * 3.0, 3.0) - 1.0, cos(t * 0.05 + rnd.w * 20.0) * 0.6);
               vA = 0.35 + 0.65 * pow(sin(t * (1.0 + rnd.x * 2.0) + rnd.y * 40.0) * 0.5 + 0.5, 3.0);`
        }
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mv;
        gl_PointSize = min(${kind === "firefly" ? "46.0" : "9.0"} * (0.5 + rnd.w) * uScale / max(0.3, -mv.z), 48.0 * uScale);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap;
      uniform float uAlpha;
      varying float vA;
      void main() {
        float a = texture2D(uMap, gl_PointCoord).r * vA * uAlpha;
        gl_FragColor = vec4(vec3(${color.map((c) => c.toFixed(2)).join(",")}) * a, 1.0);
      }`,
  });
}

export function createFx(glow: Texture, low: boolean) {
  const fireflies = new Points(cloud(low ? 40 : 80, 7, [-4.5, 4.5, 0.15, 1.6, -5, 4]), material(glow, [2.2, 2.6, 0.8], "firefly"));
  const dust = new Points(cloud(low ? 250 : 600, 8, [-3.5, 3.5, 0.3, 2.8, -3.5, 4]), material(glow, [1.6, 1.25, 0.8], "dust"));
  fireflies.frustumCulled = dust.frustumCulled = false;
  return {
    fireflies,
    dust,
    update(time: number, night: number, day: number, pixelRatio: number) {
      for (const [pts, a] of [
        [fireflies, night],
        [dust, day],
      ] as const) {
        const u = (pts.material as ShaderMaterial).uniforms;
        u.uTime.value = time;
        u.uAlpha.value = a;
        u.uScale.value = pixelRatio;
        pts.visible = a > 0.01;
      }
    },
    dispose() {
      for (const pts of [fireflies, dust]) {
        pts.geometry.dispose();
        (pts.material as ShaderMaterial).dispose();
      }
    },
  };
}
