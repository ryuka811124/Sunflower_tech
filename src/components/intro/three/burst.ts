import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CylinderGeometry,
  DoubleSide,
  Group,
  LineSegments,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector3,
} from "three";
import { rng } from "../timeline";
import { NOISE_GLSL } from "./atmosphere";

/**
 * The light of the story, all on the GPU:
 *
 * - beam:     a cool column of light rising out of the water through the seed
 * - star:     a sun-star (core, long spikes, a faint ring) for the seed's
 *             eruption, the heart of the charging bud and the burst itself
 * - converge: sparks spiralling in to the bud as it gathers its light
 * - sparks:   the explosion when the bud bursts: hot points with streaks
 * - shell:    the shockwave, a ring of light racing outward from the flower
 */

const BILLBOARD_VERTEX = /* glsl */ `
  uniform vec3 uCenter;
  uniform float uSize;
  varying vec2 vQ;
  void main() {
    vQ = position.xy;
    vec4 mv = viewMatrix * vec4(uCenter, 1.0);
    mv.xy += position.xy * uSize;
    gl_Position = projectionMatrix * mv;
  }`;

const additive = { transparent: true, depthWrite: false, blending: AdditiveBlending } as const;

export interface BurstFrame {
  time: number;
  pixelRatio: number;
  seed: Vector3;
  uplight: number;
  core: Vector3;
  star: number;
  starSize: number;
  starSpike: number;
  head: Vector3;
  forward: Vector3;
  charge: number;
  chargePhase: number;
  /** seconds since the flash (negative = not yet) */
  burstT: number;
}

export function createBurst(low: boolean) {
  const group = new Group();
  const disposables: { dispose(): void }[] = [];
  const track = <T extends { dispose(): void }>(x: T) => (disposables.push(x), x);

  /* ── beam: light from below ── */
  const beamH = 0.85;
  const beamGeo = track(new CylinderGeometry(0.055, 0.008, beamH, 40, 1, true));
  beamGeo.translate(0, beamH / 2 - 0.01, 0);
  const beamMat = track(
    new ShaderMaterial({
      ...additive,
      side: DoubleSide,
      uniforms: { uAmt: { value: 0 }, uTime: { value: 0 } },
      vertexShader: /* glsl */ `
        varying vec3 vN;
        varying vec3 vV;
        varying float vY;
        varying float vAng;
        void main() {
          vY = position.y / ${beamH.toFixed(3)};
          vAng = atan(position.z, position.x);
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vV = -mv.xyz;
          vN = normalMatrix * normal;
          gl_Position = projectionMatrix * mv;
        }`,
      fragmentShader: /* glsl */ `
        ${NOISE_GLSL}
        uniform float uAmt;
        uniform float uTime;
        varying vec3 vN;
        varying vec3 vV;
        varying float vY;
        varying float vAng;
        void main() {
          float facing = abs(dot(normalize(vN), normalize(vV)));
          float body = pow(facing, 2.5);
          float fall = pow(clamp(1.0 - vY, 0.0, 1.0), 2.4) * smoothstep(-0.02, 0.04, vY);
          float caustic = 0.45 + 0.9 * vnoise(vec2(vAng * 4.0, vY * 9.0 - uTime * 1.4)) * vnoise(vec2(vAng * 9.0 + 3.0, vY * 4.0 - uTime * 0.7));
          vec3 col = mix(vec3(0.9, 1.6, 2.4), vec3(0.35, 0.7, 1.6), smoothstep(0.0, 0.5, vY));
          gl_FragColor = vec4(col * body * fall * caustic * uAmt * 0.5, 1.0);
        }`,
    }),
  );
  const beam = new Mesh(beamGeo, beamMat);
  beam.renderOrder = 4;
  group.add(beam);

  // motes drifting up the beam
  const bmN = low ? 90 : 180;
  const bmGeo = track(new BufferGeometry());
  {
    const r = rng(77);
    const rnd = new Float32Array(bmN * 4);
    for (let i = 0; i < bmN * 4; i++) rnd[i] = r();
    bmGeo.setAttribute("position", new BufferAttribute(new Float32Array(bmN * 3), 3));
    bmGeo.setAttribute("rnd", new BufferAttribute(rnd, 4));
  }
  const bmMat = track(
    new ShaderMaterial({
      ...additive,
      uniforms: { uAmt: { value: 0 }, uTime: { value: 0 }, uScale: { value: 1 }, uOrigin: { value: new Vector3() } },
      vertexShader: /* glsl */ `
        attribute vec4 rnd;
        uniform float uTime;
        uniform float uScale;
        uniform vec3 uOrigin;
        varying float vA;
        void main() {
          float y = fract(rnd.x + uTime * (0.05 + rnd.y * 0.08));
          float rad = (0.006 + y * 0.05) * sqrt(rnd.z);
          float a = rnd.w * 6.2832 + uTime * 0.3;
          vec3 p = uOrigin + vec3(cos(a) * rad, y * 0.7, sin(a) * rad);
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((1.2 + rnd.y * 2.0) * uScale * 0.6 / max(0.05, -mv.z), 1.0, 9.0 * uScale);
          vA = smoothstep(0.0, 0.1, y) * (1.0 - y) * (0.5 + 0.5 * sin(uTime * 3.0 + rnd.z * 40.0));
        }`,
      fragmentShader: /* glsl */ `
        uniform float uAmt;
        varying float vA;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          gl_FragColor = vec4(vec3(1.0, 1.7, 2.4) * exp(-d * d * 5.0) * vA * uAmt, 1.0);
        }`,
    }),
  );
  const beamMotes = new Points(bmGeo, bmMat);
  beamMotes.frustumCulled = false;
  group.add(beamMotes);

  /* ── star: the sun-like radiance ── */
  const quad = track(new PlaneGeometry(2, 2));
  const starMat = track(
    new ShaderMaterial({
      ...additive,
      depthTest: false,
      uniforms: {
        uCenter: { value: new Vector3() },
        uSize: { value: 0.3 },
        uAmt: { value: 0 },
        uSpike: { value: 1 },
        uRot: { value: 0 },
      },
      vertexShader: BILLBOARD_VERTEX,
      fragmentShader: /* glsl */ `
        uniform float uAmt;
        uniform float uSpike;
        uniform float uRot;
        varying vec2 vQ;
        void main() {
          float r = length(vQ);
          if (r > 1.0) discard;
          float a = atan(vQ.y, vQ.x) + uRot;
          float core = exp(-r * r * 1400.0) * 8.0 + exp(-r * r * 140.0) * 1.6 + exp(-r * r * 14.0) * 0.32;
          float s4 = pow(abs(cos(a * 2.0)), 300.0) * exp(-r * 2.6);
          float s8 = pow(abs(cos(a * 2.0 - 1.5708)), 700.0) * exp(-r * 5.0);
          float s16 = pow(abs(cos(a * 4.0 - 0.8)), 900.0) * exp(-r * 9.0);
          float ring = exp(-pow((r - 0.58) / 0.01, 2.0)) * 0.12;
          float spikes = (s4 * 1.6 + s8 * 0.8 + s16 * 0.5 + ring) * uSpike;
          vec3 hot = vec3(3.0, 2.55, 2.0);
          vec3 warm = vec3(2.6, 1.35, 0.4);
          vec3 col = mix(hot, warm, smoothstep(0.0, 0.35, r)) * (core + spikes);
          gl_FragColor = vec4(col * uAmt * smoothstep(1.0, 0.75, r), 1.0);
        }`,
    }),
  );
  const star = new Mesh(quad, starMat);
  star.frustumCulled = false;
  star.renderOrder = 20;
  group.add(star);

  /* ── shell: the shockwave ── */
  const shellMat = track(
    new ShaderMaterial({
      ...additive,
      depthTest: false,
      uniforms: { uCenter: { value: new Vector3() }, uSize: { value: 2.4 }, uR: { value: 0 }, uAmt: { value: 0 } },
      vertexShader: BILLBOARD_VERTEX,
      fragmentShader: /* glsl */ `
        uniform float uR;
        uniform float uAmt;
        varying vec2 vQ;
        void main() {
          float r = length(vQ);
          if (r > 1.0) discard;
          float d = r - uR;
          float edge = exp(-d * d / 0.00018);
          float wake = exp(-pow((r - uR * 0.82) / 0.08, 2.0)) * 0.18;
          float second = exp(-pow((r - uR * 0.6) / 0.006, 2.0)) * 0.35;
          vec3 col = mix(vec3(3.0, 2.6, 2.0), vec3(2.6, 1.0, 0.3), smoothstep(0.15, 0.9, uR));
          gl_FragColor = vec4(col * (edge + wake + second) * uAmt * smoothstep(1.0, 0.85, r), 1.0);
        }`,
    }),
  );
  const shell = new Mesh(quad, shellMat);
  shell.frustumCulled = false;
  shell.renderOrder = 19;
  group.add(shell);

  /* ── converge: light gathering into the bud ── */
  const cvN = low ? 380 : 900;
  const cvGeo = track(new BufferGeometry());
  {
    const r = rng(91);
    const pos = new Float32Array(cvN * 3);
    const rnd = new Float32Array(cvN * 4);
    for (let i = 0; i < cvN; i++) {
      pos.set([r() * 2 - 1, r() * 2 - 1, r() * 2 - 1], i * 3);
      rnd.set([r(), r(), r(), r()], i * 4);
    }
    cvGeo.setAttribute("position", new BufferAttribute(pos, 3));
    cvGeo.setAttribute("rnd", new BufferAttribute(rnd, 4));
  }
  const cvMat = track(
    new ShaderMaterial({
      ...additive,
      uniforms: { uAmt: { value: 0 }, uPhase: { value: 0 }, uScale: { value: 1 }, uCenter: { value: new Vector3() } },
      vertexShader: /* glsl */ `
        attribute vec4 rnd;
        uniform float uPhase;
        uniform float uScale;
        uniform vec3 uCenter;
        varying float vA;
        varying vec3 vCol;
        void main() {
          float ph = fract(rnd.x + uPhase * (0.7 + rnd.y * 0.6));
          float rad = (0.3 + rnd.z * 0.9) * pow(1.0 - ph, 1.6);
          float ang = rnd.w * 6.2832 + ph * (2.5 + rnd.y * 3.0);
          vec3 ax = normalize(position + vec3(1e-3));
          vec3 t1 = normalize(cross(ax, vec3(0.3, 1.0, 0.2)));
          vec3 t2 = cross(ax, t1);
          vec3 p = uCenter + (t1 * cos(ang) + t2 * sin(ang)) * rad;
          vec4 mv = modelViewMatrix * vec4(p, 1.0);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp((1.5 + ph * 3.5) * uScale * 1.2 / max(0.1, -mv.z), 1.0, 12.0 * uScale);
          vA = smoothstep(0.0, 0.25, ph) * smoothstep(1.0, 0.88, ph);
          vCol = mix(vec3(2.4, 1.3, 0.4), vec3(3.0, 2.6, 2.0), ph);
        }`,
      fragmentShader: /* glsl */ `
        uniform float uAmt;
        varying float vA;
        varying vec3 vCol;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          gl_FragColor = vec4(vCol * exp(-d * d * 5.0) * vA * uAmt, 1.0);
        }`,
    }),
  );
  const converge = new Points(cvGeo, cvMat);
  converge.frustumCulled = false;
  group.add(converge);

  /* ── sparks: the explosion ── */
  const spN = low ? 650 : 1500;
  const dirs = new Float32Array(spN * 3);
  const rnds = new Float32Array(spN * 4);
  {
    const r = rng(133);
    for (let i = 0; i < spN; i++) {
      // uniform on the sphere
      const z = r() * 2 - 1;
      const a = r() * Math.PI * 2;
      const q = Math.sqrt(1 - z * z);
      dirs.set([q * Math.cos(a), q * Math.sin(a), z], i * 3);
      rnds.set([r(), r(), r(), r()], i * 4);
    }
  }
  const SPARK_VERTEX = /* glsl */ `
    attribute vec3 dir;
    attribute vec4 rnd;
    attribute float aTail;
    uniform float uT;
    uniform float uScale;
    uniform vec3 uOrigin;
    uniform vec3 uFwd;
    varying float vA;
    varying vec3 vCol;
    void main() {
      float life = 0.8 + rnd.x * 1.8;
      float t = uT - rnd.y * 0.05;
      vec3 d = normalize(dir + uFwd * 0.55);
      float v0 = mix(0.9, 4.2, pow(rnd.z, 2.2));
      float k = 2.6;
      float tt = max(t - aTail * (0.035 + 0.03 * rnd.w), 0.0);
      vec3 p = uOrigin + d * v0 * (1.0 - exp(-k * tt)) / k + vec3(0.0, -0.32, 0.0) * tt * tt;
      float age = clamp(t / life, 0.0, 1.0);
      vec4 mv = modelViewMatrix * vec4(p, 1.0);
      gl_Position = projectionMatrix * mv;
      float near = smoothstep(0.08, 0.3, -mv.z);
      vA = step(0.0, t) * pow(1.0 - age, 1.4) * near * (1.0 - aTail);
      vCol = mix(vec3(3.4, 3.0, 2.5), mix(vec3(2.8, 1.35, 0.35), vec3(1.8, 0.35, 0.08), smoothstep(0.35, 0.95, age)), smoothstep(0.0, 0.18, age));
      gl_PointSize = clamp((1.5 + rnd.w * 3.5) * (1.3 - age) * uScale * 1.6 / max(0.05, -mv.z), 0.0, 22.0 * uScale);
    }`;
  const sparkUniforms = {
    uT: { value: -1 },
    uAmt: { value: 0 },
    uScale: { value: 1 },
    uOrigin: { value: new Vector3() },
    uFwd: { value: new Vector3(0, 0, 1) },
  };
  const ptGeo = track(new BufferGeometry());
  ptGeo.setAttribute("position", new BufferAttribute(new Float32Array(spN * 3), 3));
  ptGeo.setAttribute("dir", new BufferAttribute(dirs, 3));
  ptGeo.setAttribute("rnd", new BufferAttribute(rnds, 4));
  ptGeo.setAttribute("aTail", new BufferAttribute(new Float32Array(spN), 1));
  const ptMat = track(
    new ShaderMaterial({
      ...additive,
      uniforms: sparkUniforms,
      vertexShader: SPARK_VERTEX,
      fragmentShader: /* glsl */ `
        uniform float uAmt;
        varying float vA;
        varying vec3 vCol;
        void main() {
          float d = length(gl_PointCoord - 0.5) * 2.0;
          if (d > 1.0) discard;
          gl_FragColor = vec4(vCol * (exp(-d * d * 6.0) + 0.6 * exp(-d * d * 40.0)) * vA * uAmt, 1.0);
        }`,
    }),
  );
  const sparkPoints = new Points(ptGeo, ptMat);
  sparkPoints.frustumCulled = false;
  group.add(sparkPoints);

  // streaks: each spark again as a short line from where it is to where it was
  const lnGeo = track(new BufferGeometry());
  {
    const d2 = new Float32Array(spN * 6);
    const r2 = new Float32Array(spN * 8);
    const tail = new Float32Array(spN * 2);
    for (let i = 0; i < spN; i++) {
      for (let e = 0; e < 2; e++) {
        d2.set(dirs.subarray(i * 3, i * 3 + 3), (i * 2 + e) * 3);
        r2.set(rnds.subarray(i * 4, i * 4 + 4), (i * 2 + e) * 4);
        tail[i * 2 + e] = e;
      }
    }
    lnGeo.setAttribute("position", new BufferAttribute(new Float32Array(spN * 6), 3));
    lnGeo.setAttribute("dir", new BufferAttribute(d2, 3));
    lnGeo.setAttribute("rnd", new BufferAttribute(r2, 4));
    lnGeo.setAttribute("aTail", new BufferAttribute(tail, 1));
  }
  const lnMat = track(
    new ShaderMaterial({
      ...additive,
      uniforms: sparkUniforms,
      vertexShader: SPARK_VERTEX.replace("* (1.0 - aTail)", "* (1.0 - aTail * 0.92)"),
      fragmentShader: /* glsl */ `
        uniform float uAmt;
        varying float vA;
        varying vec3 vCol;
        void main() { gl_FragColor = vec4(vCol * vA * uAmt * 0.8, 1.0); }`,
    }),
  );
  const streaks = new LineSegments(lnGeo, lnMat);
  streaks.frustumCulled = false;
  group.add(streaks);

  return {
    group,
    update(f: BurstFrame) {
      /* beam */
      beam.visible = beamMotes.visible = f.uplight > 0.005;
      beam.position.copy(f.seed);
      beamMat.uniforms.uAmt.value = f.uplight;
      beamMat.uniforms.uTime.value = f.time;
      bmMat.uniforms.uAmt.value = f.uplight;
      bmMat.uniforms.uTime.value = f.time;
      bmMat.uniforms.uScale.value = f.pixelRatio;
      bmMat.uniforms.uOrigin.value.copy(f.seed);

      /* star */
      star.visible = f.star > 0.002;
      const su = starMat.uniforms;
      su.uCenter.value.copy(f.core);
      su.uSize.value = f.starSize;
      su.uAmt.value = f.star;
      su.uSpike.value = f.starSpike;
      su.uRot.value = f.time * 0.05;

      /* gathering light */
      converge.visible = f.charge > 0.01 && f.burstT < 0;
      cvMat.uniforms.uAmt.value = f.charge;
      cvMat.uniforms.uPhase.value = f.chargePhase;
      cvMat.uniforms.uScale.value = f.pixelRatio;
      cvMat.uniforms.uCenter.value.copy(f.head);

      /* the burst */
      const t = f.burstT;
      const live = t >= 0 && t < 3.2;
      sparkPoints.visible = streaks.visible = live;
      sparkUniforms.uT.value = t;
      sparkUniforms.uAmt.value = live ? 1 : 0;
      sparkUniforms.uScale.value = f.pixelRatio;
      sparkUniforms.uOrigin.value.copy(f.head);
      sparkUniforms.uFwd.value.copy(f.forward);
      shell.visible = t >= 0 && t < 1.6;
      shellMat.uniforms.uCenter.value.copy(f.head);
      shellMat.uniforms.uR.value = 1 - Math.pow(1 - Math.min(1, Math.max(0, t) / 1.2), 3);
      shellMat.uniforms.uAmt.value = Math.exp(-Math.max(0, t) * 2.2) * 1.4;
    },
    dispose() {
      disposables.forEach((d) => d.dispose());
    },
  };
}
