import { DataTexture, Matrix4, Mesh, PlaneGeometry, ShaderMaterial, Vector2, type IUniform } from "three";
import { Reflector } from "three/addons/objects/Reflector.js";
import { SKY_GLSL, atmosphere } from "./atmosphere";

/**
 * A black mirror lake that runs to the horizon. It reflects the sky, the
 * flowers and the lights (with a real mirror camera on capable devices),
 * with slow ripples, rings spreading from the flower's stem and a glittering
 * path under the sun.
 */
const LakeShader = {
  name: "Lake",
  uniforms: {
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: null },
    uMirror: { value: 1 },
    uRings: { value: 0 },
    uPool: { value: 0 },
    uUplight: { value: 0 },
    uShock: { value: new Vector2() }, // radius (m), strength
  } as Record<string, IUniform>,
  vertexShader: /* glsl */ `
    uniform mat4 textureMatrix;
    varying vec4 vUv;
    varying vec3 vWorld;
    void main() {
      vUv = textureMatrix * vec4(position, 1.0);
      vec4 w = modelMatrix * vec4(position, 1.0);
      vWorld = w.xyz;
      gl_Position = projectionMatrix * viewMatrix * w;
    }`,
  fragmentShader: /* glsl */ `
    ${SKY_GLSL}
    uniform sampler2D tDiffuse;
    uniform float uMirror;
    uniform float uRings;
    uniform float uPool;
    uniform float uUplight;
    uniform vec2 uShock;
    varying vec4 vUv;
    varying vec3 vWorld;

    void main() {
      vec3 toCam = cameraPosition - vWorld;
      float dist = length(toCam);
      vec3 V = toCam / dist;
      vec2 p = vWorld.xz;
      float t = uTime;

      // slope of the water: two scales of drifting noise, plus rings from the stem
      vec2 g = (vec2(vnoise(p * 1.1 + vec2(t * 0.12, 0.0)), vnoise(p * 1.1 + vec2(5.0, t * 0.1))) - 0.5) * 0.16;
      g += (vec2(vnoise(p * 3.7 - vec2(t * 0.28, 0.0)), vnoise(p * 3.7 + vec2(3.0, t * 0.24))) - 0.5) * 0.07;
      float r = length(p);
      g += (p / (r + 1e-3)) * sin(r * 8.0 - t * 2.0) * exp(-r * 0.28) * 0.07 * uRings;
      // fine rings round the seed, seen in the close-up of the opening
      g += (p / (r + 1e-3)) * sin(r * 60.0 - t * 3.0) * exp(-r * 6.0) * smoothstep(0.012, 0.03, r) * 0.06 * uRings;
      // the shockwave of the burst, racing out across the water
      float sd = r - uShock.x;
      g += (p / (r + 1e-3)) * sin(sd * 5.0) * exp(-sd * sd * 0.5) * 0.3 * uShock.y;
      g *= smoothstep(140.0, 4.0, dist);
      vec3 N = normalize(vec3(-g.x, 1.0, -g.y));

      float fres = 0.16 + 0.84 * pow(1.0 - max(dot(N, V), 0.0), 5.0);
      vec3 R = reflect(-V, N);
      vec3 refl;
      if (uMirror > 0.5) {
        vec4 uv = vUv;
        uv.xy += N.xz * 0.05 * uv.w;
        refl = texture2DProj(tDiffuse, uv).rgb;
      } else {
        refl = skyHaze(normalize(vec3(R.x, abs(R.y), R.z)));
      }
      vec3 col = mix(vec3(0.002, 0.001, 0.006), refl, fres * 0.72);

      // glitter where the sun's reflection lands on a ripple
      float sp = pow(max(dot(R, uSunDir), 0.0), 900.0);
      float twinkle = step(0.55, vnoise(p * 22.0 + t * 1.7));
      col += vec3(9.0, 5.0, 1.8) * sp * twinkle * uSunUp * (1.0 + 1.5 * uBlaze);
      col += vec3(1.2, 0.5, 0.12) * pow(max(dot(R, uSunDir), 0.0), 40.0) * (0.25 + 0.5 * uBlaze) * uSunUp;
      col += vec3(1.0, 0.42, 0.08) * pow(max(dot(R, uSunDir), 0.0), 7.0) * 0.12 * uBlaze * uSunUp;

      // light rising from under the water: a cool pool and shifting caustics round the seed
      float cau = vnoise(p * 70.0 + vec2(t * 0.9, -t * 0.6)) * vnoise(p * 48.0 - vec2(t * 0.5, t * 0.8));
      col += vec3(0.5, 1.1, 2.0) * (exp(-r * r / 0.0006) * 1.1 + pow(cau, 1.8) * 1.1 * exp(-r * r / 0.005) + exp(-r * r / 0.03) * 0.05) * uUplight;

      // the ring of light of the shockwave
      col += vec3(2.6, 1.3, 0.4) * exp(-sd * sd / (0.25 + uShock.x * 0.02)) * uShock.y * smoothstep(0.0, 0.6, uShock.x);

      // a pool of warm light under the flower
      col += vec3(1.0, 0.45, 0.1) * exp(-r * 1.3) * 0.22 * uPool;

      // into the haze at the horizon
      vec3 haze = skyHaze(normalize(vec3(-V.x, 0.0, -V.z)));
      col = mix(col, haze, smoothstep(60.0, 1100.0, dist));
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export function createLake(low: boolean) {
  const geometry = new PlaneGeometry(3000, 3000, 120, 120);
  let mesh: Mesh;
  let reflector: Reflector | null = null;
  let material: ShaderMaterial;
  if (low) {
    const blank = new DataTexture(new Uint8Array(4), 1, 1);
    blank.needsUpdate = true;
    material = new ShaderMaterial({
      ...LakeShader,
      uniforms: { ...atmosphere, ...LakeShader.uniforms, tDiffuse: { value: blank }, textureMatrix: { value: new Matrix4() } },
    });
    material.uniforms.uMirror.value = 0;
    mesh = new Mesh(geometry, material);
  } else {
    reflector = new Reflector(geometry, { shader: LakeShader, clipBias: 0.002, textureWidth: 512, textureHeight: 512, multisample: 0 });
    material = reflector.material as ShaderMaterial;
    // share the sky uniforms by reference (the Reflector cloned its own)
    Object.assign(material.uniforms, atmosphere);
    mesh = reflector;
  }
  mesh.rotation.x = -Math.PI / 2;
  mesh.renderOrder = -5;
  return {
    mesh,
    uniforms: material.uniforms,
    setSize(w: number, h: number) {
      reflector?.getRenderTarget().setSize(Math.max(64, Math.round(w * 0.5)), Math.max(64, Math.round(h * 0.5)));
    },
    dispose() {
      geometry.dispose();
      if (reflector) reflector.dispose();
      else {
        (material.uniforms.tDiffuse.value as DataTexture).dispose();
        material.dispose();
      }
    },
  };
}
