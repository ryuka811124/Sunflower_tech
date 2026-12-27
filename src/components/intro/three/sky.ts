import {
  AdditiveBlending,
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Group,
  Mesh,
  Points,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
} from "three";
import { Sky } from "three/addons/objects/Sky.js";
import { rng } from "../timeline";

/**
 * Physically based daylight (Preetham sky with clouds) plus what it lacks
 * before sunrise: a twilight dome (deep blue overhead, a warm band on the
 * eastern horizon) and twinkling stars.
 */
export class SkyRig {
  group = new Group();
  sky = new Sky();
  sunDir = new Vector3();
  private twilight: Mesh;
  private stars: Points;

  constructor() {
    this.sky.scale.setScalar(1800);
    const u = this.sky.material.uniforms;
    u.rayleigh.value = 2.4;
    u.mieCoefficient.value = 0.0055;
    u.mieDirectionalG.value = 0.86;
    u.cloudCoverage.value = 0.42;
    u.cloudDensity.value = 0.5;
    u.cloudElevation.value = 0.55;
    u.cloudScale.value = 0.00022;
    u.cloudSpeed.value = 0.00003;
    this.sky.renderOrder = -3;
    this.group.add(this.sky);

    this.twilight = new Mesh(
      new SphereGeometry(1500, 48, 24),
      new ShaderMaterial({
        side: BackSide,
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uNight: { value: 1 }, uTwilight: { value: 0 }, uSun: { value: new Vector3(1, 0, 0) } },
        vertexShader: /* glsl */ `
          varying vec3 vDir;
          void main() {
            vDir = normalize(position);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = p.xyww;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uNight;
          uniform float uTwilight;
          uniform vec3 uSun;
          varying vec3 vDir;
          void main() {
            float h = clamp(vDir.y, -0.2, 1.0);
            vec3 zenith = vec3(0.004, 0.007, 0.02);
            vec3 horizon = vec3(0.02, 0.035, 0.085);
            vec3 night = mix(horizon, zenith, pow(max(h, 0.0), 0.45));
            // the warm band on the horizon toward the coming sun
            vec2 sh = normalize(uSun.xz);
            float toward = max(dot(normalize(vDir.xz + 1e-5), sh), 0.0);
            float band = exp(-max(h, 0.0) * 9.0) * pow(toward, 2.5);
            float upper = exp(-max(h, 0.0) * 3.0) * pow(toward, 1.4);
            vec3 glow = vec3(0.55, 0.2, 0.06) * band + vec3(0.12, 0.08, 0.16) * upper;
            vec3 col = night * uNight + glow * uTwilight;
            if (vDir.y < -0.02) col *= 0.3;
            gl_FragColor = vec4(col, 1.0);
          }`,
      }),
    );
    this.twilight.renderOrder = -2;
    this.twilight.frustumCulled = false;
    this.group.add(this.twilight);

    const r = rng(12);
    const N = 2200;
    const pos = new Float32Array(N * 3);
    const seed = new Float32Array(N * 2);
    for (let i = 0; i < N; i++) {
      const y = Math.pow(r(), 0.7) * 0.98 + 0.02;
      const a = r() * Math.PI * 2;
      const rr = Math.sqrt(1 - y * y);
      pos.set([Math.cos(a) * rr * 1400, y * 1400, Math.sin(a) * rr * 1400], i * 3);
      seed.set([r(), Math.pow(r(), 3)], i * 2);
    }
    const sg = new BufferGeometry();
    sg.setAttribute("position", new BufferAttribute(pos, 3));
    sg.setAttribute("seed", new BufferAttribute(seed, 2));
    this.stars = new Points(
      sg,
      new ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: AdditiveBlending,
        uniforms: { uTime: { value: 0 }, uAlpha: { value: 1 }, uScale: { value: 1 } },
        vertexShader: /* glsl */ `
          attribute vec2 seed;
          uniform float uTime;
          uniform float uScale;
          varying float vA;
          void main() {
            vA = (0.45 + 0.55 * sin(uTime * (0.8 + seed.x * 2.5) + seed.x * 40.0)) * (0.35 + seed.y * 1.6);
            vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
            gl_Position = p.xyww;
            gl_PointSize = (1.2 + seed.y * 2.4) * uScale;
          }`,
        fragmentShader: /* glsl */ `
          uniform float uAlpha;
          varying float vA;
          void main() {
            float d = length(gl_PointCoord - 0.5);
            float a = smoothstep(0.5, 0.0, d);
            gl_FragColor = vec4(vec3(1.0, 0.97, 0.9) * a * vA * uAlpha, 1.0);
          }`,
      }),
    );
    this.stars.renderOrder = -1;
    this.stars.frustumCulled = false;
    this.group.add(this.stars);
  }

  /** elevation/azimuth in degrees; azimuth measured from +z toward +x. */
  update(elevation: number, azimuth: number, night: number, time: number, pixelRatio: number) {
    const el = (elevation * Math.PI) / 180;
    const az = (azimuth * Math.PI) / 180;
    this.sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), Math.cos(az) * Math.cos(el));
    const u = this.sky.material.uniforms;
    u.sunPosition.value.copy(this.sunDir);
    u.time.value = time * 1000;
    // clouds and haze thicken a little toward morning
    u.cloudCoverage.value = 0.38 + 0.08 * (1 - night);
    const tm = this.twilight.material as ShaderMaterial;
    tm.uniforms.uNight.value = Math.min(1, night * 1.2);
    // nautical → civil twilight: the band grows as the sun nears the horizon, then hands over to the sky model
    const tw = Math.max(0, Math.min(1, (elevation + 13) / 10)) * Math.max(0, Math.min(1, (3 - elevation) / 4));
    tm.uniforms.uTwilight.value = tw;
    tm.uniforms.uSun.value.copy(this.sunDir);
    const sm = this.stars.material as ShaderMaterial;
    sm.uniforms.uTime.value = time;
    sm.uniforms.uAlpha.value = Math.pow(night, 1.5);
    sm.uniforms.uScale.value = pixelRatio;
    this.stars.visible = night > 0.02;
  }

  dispose() {
    this.sky.dispose();
    this.twilight.geometry.dispose();
    (this.twilight.material as ShaderMaterial).dispose();
    this.stars.geometry.dispose();
    (this.stars.material as ShaderMaterial).dispose();
  }
}
