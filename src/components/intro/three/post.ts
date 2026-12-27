import {
  HalfFloatType,
  ShaderMaterial,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderTarget,
  type Camera,
  type Scene,
  type Texture,
  type WebGLRenderer,
} from "three";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { FullScreenQuad, Pass } from "three/addons/postprocessing/Pass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";

const QUAD_VERTEX = /* glsl */ `
  varying vec2 vUv;
  void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }`;

/**
 * Anamorphic streaks: the brightest points (the sun, beads, glints on the
 * water) are smeared into long, thin horizontal flares, as a cinema lens does.
 */
class StreakPass extends Pass {
  strength = 0.4;
  tint = new Vector3(1.0, 0.55, 0.75);
  private a = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  private b = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  private quad = new FullScreenQuad();
  private extract = new ShaderMaterial({
    uniforms: { tDiffuse: { value: null as Texture | null }, uThreshold: { value: 3.5 } },
    vertexShader: QUAD_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uThreshold;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = max(c.r, max(c.g, c.b));
        gl_FragColor = vec4(c * max(l - uThreshold, 0.0) / max(l, 1e-4), 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  private blur = new ShaderMaterial({
    uniforms: { tDiffuse: { value: null as Texture | null }, uStep: { value: 0 } },
    vertexShader: QUAD_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform float uStep;
      varying vec2 vUv;
      void main() {
        vec3 s = texture2D(tDiffuse, vUv).rgb * 0.2;
        for (int i = 1; i <= 6; i++) {
          float fi = float(i);
          float w = 0.2 * exp(-fi * fi / 14.0);
          s += texture2D(tDiffuse, vUv + vec2(fi * uStep, 0.0)).rgb * w;
          s += texture2D(tDiffuse, vUv - vec2(fi * uStep, 0.0)).rgb * w;
        }
        gl_FragColor = vec4(s, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  private composite = new ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null as Texture | null },
      tStreak: { value: null as Texture | null },
      uStrength: { value: 0.5 },
      uTint: { value: new Vector3() },
    },
    vertexShader: QUAD_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform sampler2D tStreak;
      uniform float uStrength;
      uniform vec3 uTint;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        gl_FragColor = vec4(c + texture2D(tStreak, vUv).rgb * uTint * uStrength, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  private texel = 1;

  setSize(w: number, h: number) {
    const sw = Math.max(2, Math.round(w / 4));
    const sh = Math.max(2, Math.round(h / 10));
    this.a.setSize(sw, sh);
    this.b.setSize(sw, sh);
    this.texel = 1 / sw;
  }

  render(renderer: WebGLRenderer, writeBuffer: WebGLRenderTarget, readBuffer: WebGLRenderTarget) {
    const q = this.quad;
    this.extract.uniforms.tDiffuse.value = readBuffer.texture;
    q.material = this.extract;
    renderer.setRenderTarget(this.a);
    q.render(renderer);
    // three widening passes give a long, smooth streak
    let src = this.a;
    let dst = this.b;
    for (const step of [1.5, 5, 15]) {
      this.blur.uniforms.tDiffuse.value = src.texture;
      this.blur.uniforms.uStep.value = step * this.texel;
      q.material = this.blur;
      renderer.setRenderTarget(dst);
      q.render(renderer);
      [src, dst] = [dst, src];
    }
    const c = this.composite.uniforms;
    c.tDiffuse.value = readBuffer.texture;
    c.tStreak.value = src.texture;
    c.uStrength.value = this.strength;
    (c.uTint.value as Vector3).copy(this.tint);
    q.material = this.composite;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    q.render(renderer);
  }

  dispose() {
    this.a.dispose();
    this.b.dispose();
    this.quad.dispose();
    this.extract.dispose();
    this.blur.dispose();
    this.composite.dispose();
  }
}

/**
 * Light shafts: the bright parts of the image near a light (the seed, the
 * bud, the sun) are smeared out along rays from it, so the light seems to
 * pour between the petals and across the air.
 */
class GodRaysPass extends Pass {
  center = new Vector2(0.5, 0.5);
  strength = 0;
  aspect = 1;
  tint = new Vector3(1.0, 0.78, 0.5);
  private a = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  private b = new WebGLRenderTarget(1, 1, { type: HalfFloatType });
  private quad = new FullScreenQuad();
  private extract = new ShaderMaterial({
    uniforms: { tDiffuse: { value: null as Texture | null }, uCenter: { value: new Vector2() }, uAspect: { value: 1 } },
    vertexShader: QUAD_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform vec2 uCenter;
      uniform float uAspect;
      varying vec2 vUv;
      void main() {
        vec3 c = texture2D(tDiffuse, vUv).rgb;
        float l = max(c.r, max(c.g, c.b));
        vec2 d = (vUv - uCenter) * vec2(uAspect, 1.0);
        // capped, so a single blinding point (the sun disc) cannot flood the shafts
        gl_FragColor = vec4(c * min(max(l - 1.2, 0.0), 1.6) / max(l, 1e-4) * exp(-dot(d, d) * 70.0), 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  private radial: ShaderMaterial;
  private composite = new ShaderMaterial({
    uniforms: {
      tDiffuse: { value: null as Texture | null },
      tRays: { value: null as Texture | null },
      uStrength: { value: 0 },
      uTint: { value: new Vector3() },
    },
    vertexShader: QUAD_VERTEX,
    fragmentShader: /* glsl */ `
      uniform sampler2D tDiffuse;
      uniform sampler2D tRays;
      uniform float uStrength;
      uniform vec3 uTint;
      varying vec2 vUv;
      void main() {
        gl_FragColor = vec4(texture2D(tDiffuse, vUv).rgb + texture2D(tRays, vUv).rgb * uTint * uStrength, 1.0);
      }`,
    depthTest: false,
    depthWrite: false,
  });
  constructor(
    private scale: number,
    samples: number,
  ) {
    super();
    this.radial = new ShaderMaterial({
      uniforms: { tDiffuse: { value: null as Texture | null }, uCenter: { value: new Vector2() }, uDensity: { value: 1 } },
      vertexShader: QUAD_VERTEX,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform vec2 uCenter;
        uniform float uDensity;
        varying vec2 vUv;
        void main() {
          const int N = ${samples};
          vec2 delta = (vUv - uCenter) * uDensity / float(N);
          vec2 uv = vUv;
          vec3 acc = texture2D(tDiffuse, uv).rgb;
          float w = 1.0;
          float sum = 1.0;
          for (int i = 0; i < N; i++) {
            uv -= delta;
            w *= 0.96;
            acc += texture2D(tDiffuse, uv).rgb * w;
            sum += w;
          }
          gl_FragColor = vec4(acc / sum, 1.0);
        }`,
      depthTest: false,
      depthWrite: false,
    });
  }

  setSize(w: number, h: number) {
    const sw = Math.max(2, Math.round(w / this.scale));
    const sh = Math.max(2, Math.round(h / this.scale));
    this.a.setSize(sw, sh);
    this.b.setSize(sw, sh);
  }

  render(renderer: WebGLRenderer, writeBuffer: WebGLRenderTarget, readBuffer: WebGLRenderTarget) {
    const q = this.quad;
    const ex = this.extract.uniforms;
    ex.tDiffuse.value = readBuffer.texture;
    (ex.uCenter.value as Vector2).copy(this.center);
    ex.uAspect.value = this.aspect;
    q.material = this.extract;
    renderer.setRenderTarget(this.a);
    q.render(renderer);
    // a long pass, then a short one that fills the gaps between its samples
    let src = this.a;
    let dst = this.b;
    for (const density of [0.92, 0.22]) {
      const u = this.radial.uniforms;
      u.tDiffuse.value = src.texture;
      (u.uCenter.value as Vector2).copy(this.center);
      u.uDensity.value = density;
      q.material = this.radial;
      renderer.setRenderTarget(dst);
      q.render(renderer);
      [src, dst] = [dst, src];
    }
    const c = this.composite.uniforms;
    c.tDiffuse.value = readBuffer.texture;
    c.tRays.value = src.texture;
    c.uStrength.value = this.strength;
    (c.uTint.value as Vector3).copy(this.tint);
    q.material = this.composite;
    renderer.setRenderTarget(this.renderToScreen ? null : writeBuffer);
    q.render(renderer);
  }

  dispose() {
    this.a.dispose();
    this.b.dispose();
    this.quad.dispose();
    this.extract.dispose();
    this.radial.dispose();
    this.composite.dispose();
  }
}

/** Final grade (after tone mapping): saturation, split toning, vignette, lens fringe and fine grain. */
const FinishShader = {
  name: "FinishShader",
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uGrain: { value: 0.028 },
    uVignette: { value: 0.42 },
    uAspect: { value: 1 },
    uSaturation: { value: 1.18 },
    uFlash: { value: 0 },
    uFlashCenter: { value: new Vector2(0.5, 0.5) },
    uShock: { value: new Vector4(0.5, 0.5, 0, 0) }, // centre, radius, strength
  },
  vertexShader: /* glsl */ `
    varying vec2 vUv;
    void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uGrain;
    uniform float uVignette;
    uniform float uAspect;
    uniform float uSaturation;
    uniform float uFlash;
    uniform vec2 uFlashCenter;
    uniform vec4 uShock;
    varying vec2 vUv;
    float hash(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
    void main() {
      // the shockwave bends the image as it passes
      vec2 sc = (vUv - uShock.xy) * vec2(uAspect, 1.0);
      float sd = length(sc);
      float sw = sd - uShock.z;
      float ring = exp(-sw * sw / 0.0016) * uShock.w;
      vec2 uv = vUv - (sc / max(sd, 1e-4)) / vec2(uAspect, 1.0) * ring * 0.03;
      vec2 c = uv - 0.5;
      float r2 = dot(c * vec2(uAspect, 1.0), c * vec2(uAspect, 1.0));
      vec2 off = c * r2 * 0.01 * (1.0 + 5.0 * uFlash + 4.0 * ring);
      vec3 col;
      col.r = texture2D(tDiffuse, uv + off).r;
      col.g = texture2D(tDiffuse, uv).g;
      col.b = texture2D(tDiffuse, uv - off).b;
      float l = dot(col, vec3(0.2126, 0.7152, 0.0722));
      col = mix(vec3(l), col, uSaturation);
      col += vec3(0.012, -0.006, 0.03) * (1.0 - smoothstep(0.0, 0.4, l));
      col += vec3(0.03, 0.012, -0.03) * smoothstep(0.5, 1.0, l);
      col = clamp(col, 0.0, 1.0);
      col = mix(col, col * col * (3.0 - 2.0 * col), 0.38);
      col *= 1.0 - uVignette * (1.0 - uFlash) * smoothstep(0.12, 1.15, r2 * 1.5);
      col += vec3(1.0, 0.78, 0.45) * ring * 0.14;
      // the flash: white-gold light from the burst, strongest at its source
      vec2 fc = (vUv - uFlashCenter) * vec2(uAspect, 1.0);
      float fl = clamp(uFlash * (0.5 + 0.7 * exp(-dot(fc, fc) * 2.5)), 0.0, 1.0);
      col = mix(col, vec3(1.0, 0.96, 0.88), fl);
      float n = hash(vUv * vec2(1931.0, 1777.0) + fract(uTime * 7.13)) - 0.5;
      col += n * uGrain * (1.0 - l * 0.6);
      gl_FragColor = vec4(col, 1.0);
    }`,
};

export function createPost(renderer: WebGLRenderer, scene: Scene, camera: Camera, low: boolean) {
  const composer = new EffectComposer(renderer, new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples: low ? 2 : 4 }));
  composer.addPass(new RenderPass(scene, camera));
  const rays = new GodRaysPass(low ? 4 : 3, low ? 18 : 30);
  composer.addPass(rays);
  const streak = new StreakPass();
  composer.addPass(streak);
  const bloom = new UnrealBloomPass(new Vector2(256, 256), low ? 0.28 : 0.3, 0.16, 1.6);
  composer.addPass(bloom);
  composer.addPass(new OutputPass());
  const finish = new ShaderPass(FinishShader);
  composer.addPass(finish);
  return {
    composer,
    bloom,
    streak,
    rays,
    finish: finish.uniforms as {
      uFlash: { value: number };
      uFlashCenter: { value: Vector2 };
      uShock: { value: Vector4 };
    },
    setSize(w: number, h: number, dpr: number) {
      composer.setPixelRatio(dpr);
      composer.setSize(w, h);
      bloom.resolution.set(w * dpr * 0.5, h * dpr * 0.5);
      finish.uniforms.uAspect.value = w / h;
      rays.aspect = w / h;
    },
    update(time: number) {
      finish.uniforms.uTime.value = time;
    },
    dispose() {
      streak.dispose();
      rays.dispose();
      composer.dispose();
    },
  };
}
