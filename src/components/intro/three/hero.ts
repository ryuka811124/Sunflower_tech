import {
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshPhysicalMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  Quaternion,
  SphereGeometry,
  Vector3,
  type Texture,
} from "three";
import { GOLDEN_ANGLE, SEED_COUNT, clamp, lerp, rng, smooth } from "../timeline";
import { bractTexture, leafTexture, petalTexture, seedHuskTexture } from "./textures";

/* Real-world scale, in metres. */
export const HEAD_R = 0.165;
export const STEM_H = 1.72;
const DOME = 0.16; // depth of the seed-head dome relative to its radius

/** The pause, in seconds, between the bud drawing in its breath and bursting. */
export const INHALE = 0.2;

const UP = new Vector3(0, 1, 0);
const _m = new Matrix4();
const _q = new Quaternion();
const _q2 = new Quaternion();
const _v = new Vector3();
const _v2 = new Vector3();
const _s = new Vector3();
const _x = new Vector3();
const _y = new Vector3();
const X_AXIS = new Vector3(1, 0, 0);
const Y_AXIS = new Vector3(0, 1, 0);
const Z_AXIS = new Vector3(0, 0, 1);

/** A fast, springy opening: 0 → 1 with one overshoot of about 12 %, settled by t = 1. */
export const spring = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(9 * t));
const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);

/**
 * A ray floret as a real sunflower grows it: a slim claw at the base, then a
 * broad oval blade with a full, rounded tip. It is softly cupped, with two
 * shallow grooves, bows up from the disc and arches gently back, its margins
 * rippling and the blade turning slightly along its length. Base at the
 * origin, along +y, front face +z.
 */
export function petalGeometry(length: number, width: number, cup: number, arch: number, seed = 1, twist = 0) {
  const SL = 22;
  const SW = 10;
  const r = rng(seed);
  const wob = r() * 6;
  const wob2 = r() * 6;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= SL; i++) {
    const u = i / SL;
    const c = smooth(0, 0.34, u);
    const tipT = Math.max(0, (u - 0.7) / 0.3);
    // claw → broad oval → a rounded (elliptic) end; never a point
    const shape = (0.24 + 0.76 * c) * Math.sqrt(Math.max(0, 1 - tipT * tipT)) * (1 - 0.05 * u);
    const hw = (width / 2) * shape;
    const ang = twist * u * u;
    const ca = Math.cos(ang);
    const sa = Math.sin(ang);
    for (let j = 0; j <= SW; j++) {
      const v = (j / SW) * 2 - 1;
      const x = v * hw;
      const y = u * length;
      let z = cup * hw * v * v; // a soft U, edges raised
      z += 0.05 * hw * (0.5 - 0.5 * Math.cos(v * Math.PI * 3)) * Math.sin(Math.PI * u); // two shallow grooves
      z += arch * length * (0.22 * Math.sin(Math.PI * u) - 0.55 * u * u * u); // bows up, then arches back
      z += 0.035 * length * Math.sin(u * 8.5 + wob + v * 1.3) * Math.abs(v) ** 3; // rippling margins
      z += 0.012 * length * Math.sin(u * 5 + wob2) * u; // no blade lies quite flat
      pos.push(x * ca - z * sa, y, x * sa + z * ca);
      uv.push(v * 0.5 + 0.5, u);
    }
  }
  for (let i = 0; i < SL; i++) {
    for (let j = 0; j < SW; j++) {
      const a = i * (SW + 1) + j;
      const b = a + SW + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A bract: a pointed green blade with a folded midrib, base at the origin, along +y. */
function bladeGeometry(length: number, width: number, fold: number, curl: number, seed = 1) {
  const SL = 16;
  const SW = 6;
  const r = rng(seed);
  const wob = r() * 6;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= SL; i++) {
    const u = i / SL;
    // narrow claw, broad shoulder, then a long taper to a sharp point
    const body = Math.pow(Math.sin(Math.PI * Math.pow(u, 0.72)), 0.78);
    const hw = (width / 2) * (0.16 * (1 - u) + 0.9 * body);
    for (let j = 0; j <= SW; j++) {
      const v = (j / SW) * 2 - 1;
      const x = v * hw;
      const y = u * length;
      // V-fold along the midrib, edges raised; the tip curls back
      const z = fold * hw * Math.abs(v) - curl * length * u * u * u + 0.002 * Math.sin(u * 8 + wob) * v;
      pos.push(x, y, z);
      uv.push(v * 0.5 + 0.5, u);
    }
  }
  for (let i = 0; i < SL; i++) {
    for (let j = 0; j < SW; j++) {
      const a = i * (SW + 1) + j;
      const b = a + SW + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** A leaf lying along +x (base at origin), width along z, bending in y. */
export function leafGeometry() {
  const SU = 14;
  const SV = 8;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= SU; i++) {
    const u = i / SU;
    for (let j = 0; j <= SV; j++) {
      const v = j / SV - 0.5;
      const x = u;
      const z = v * 0.5;
      const y = 0.16 * u - 0.4 * u * u + 0.16 * Math.abs(v) * Math.sin(Math.PI * u) + 0.02 * Math.sin(u * 22) * v * v * 4;
      pos.push(x, y, z);
      uv.push(u, v + 0.5);
    }
  }
  for (let i = 0; i < SU; i++) {
    for (let j = 0; j < SV; j++) {
      const a = i * (SV + 1) + j;
      const b = a + SV + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
  g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** Tube whose radius tapers from base to tip; re-shaped in place when the stem bends. */
class TaperTube {
  geometry = new BufferGeometry();
  private pos: Float32Array;
  private nrm: Float32Array;
  constructor(
    private segs = 48,
    private radial = 9,
  ) {
    const n = (segs + 1) * (radial + 1);
    this.pos = new Float32Array(n * 3);
    this.nrm = new Float32Array(n * 3);
    const uv = new Float32Array(n * 2);
    const idx: number[] = [];
    for (let i = 0; i <= segs; i++) {
      for (let j = 0; j <= radial; j++) {
        const k = i * (radial + 1) + j;
        uv[k * 2] = j / radial;
        uv[k * 2 + 1] = i / segs;
        if (i < segs && j < radial) {
          const a = k;
          const b = k + radial + 1;
          idx.push(a, a + 1, b, a + 1, b + 1, b);
        }
      }
    }
    const pa = new BufferAttribute(this.pos, 3);
    pa.setUsage(DynamicDrawUsage);
    const na = new BufferAttribute(this.nrm, 3);
    na.setUsage(DynamicDrawUsage);
    this.geometry.setAttribute("position", pa);
    this.geometry.setAttribute("normal", na);
    this.geometry.setAttribute("uv", new BufferAttribute(uv, 2));
    this.geometry.setIndex(idx);
  }
  update(curve: CatmullRomCurve3, r0: number, r1: number) {
    const { segs, radial } = this;
    const frames = curve.computeFrenetFrames(segs, false);
    for (let i = 0; i <= segs; i++) {
      const t = i / segs;
      const P = curve.getPointAt(t, _v);
      const N = frames.normals[i];
      const B = frames.binormals[i];
      const r = lerp(r0, r1, Math.pow(t, 0.8));
      for (let j = 0; j <= radial; j++) {
        const a = (j / radial) * Math.PI * 2;
        const c = Math.cos(a);
        const s = Math.sin(a);
        const nx = N.x * c + B.x * s;
        const ny = N.y * c + B.y * s;
        const nz = N.z * c + B.z * s;
        const k = (i * (radial + 1) + j) * 3;
        this.pos[k] = P.x + nx * r;
        this.pos[k + 1] = P.y + ny * r;
        this.pos[k + 2] = P.z + nz * r;
        this.nrm[k] = nx;
        this.nrm[k + 1] = ny;
        this.nrm[k + 2] = nz;
      }
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.attributes.normal.needsUpdate = true;
    this.geometry.computeBoundingSphere();
  }
}

interface PetalSpec {
  a: number;
  scale: number;
  order: number; // 0..1, when it opens within its ring
  twist: number;
  jitter: number; // alternating offset in the bud, so the blades overlap like scales
  phase: number;
}

/**
 * Two rows of broad ray florets, overlapping like a full, opulent bloom.
 * Each opens at its own tilt (0 = flat, outward; positive = leaning forward),
 * from a bud in which every petal is folded in over the disc.
 */
const RINGS = [
  { count: 34, len: 0.2, wid: 0.068, rad: 0.95, z: -0.011, open: -0.04, bud: 2.18, delay: 0.0, cup: 0.4, arch: 0.18, off: 0 },
  { count: 34, len: 0.178, wid: 0.064, rad: 0.92, z: -0.003, open: 0.2, bud: 2.32, delay: 0.06, cup: 0.5, arch: 0.12, off: Math.PI / 34 },
];
/** Each ring is drawn with two petal shapes (twisting either way), so no two neighbours match. */
const VARIANTS = 2;

export interface HeroInput {
  time: number;
  dt: number;
  stem: number;
  head: number;
  leaves: number;
  seeds: number;
  /** seconds since the bud burst (negative while it draws in its breath; very negative = still a bud) */
  openT: number;
  /** 0..1 the inhale just before the burst */
  inhale: number;
  charge: number;
  pulse: number; // 0..1 heartbeat while charging
  uplight: number; // the cool light rising from under the water
  ignite: number; // 0..1 the seed alight
  glow: number; // 0..1 the florets' inner light
  backlight: number; // 0..1 how much the sun shines through the petals
  life: number; // 0..1 petals breathe once open
  faceTarget: Vector3; // world point the head turns toward
  reduced: boolean;
  snap?: boolean;
}

export class HeroSunflower {
  group = new Group();
  head = new Group();
  headCenter = new Vector3(0, 0.02, 0);
  facing = new Vector3(0, 0.3, 1).normalize();
  /** where the light lives: the seed, then the heart of the bud */
  core = new Vector3();
  seedPosition = new Vector3(0, 0.004, 0);

  private florets: InstancedMesh;
  private floretBase: { p: Vector3; n: Quaternion; s: number }[] = [];
  private lastSeeds = -1;
  private disc: Mesh;
  private discGroup = new Group();
  private petals: { mesh: InstancedMesh; ring: number; specs: PetalSpec[] }[] = [];
  private bracts: InstancedMesh;
  private bractSpecs: PetalSpec[];
  private stem = new TaperTube();
  private stemMesh: Mesh;
  private leaves: { pivot: Object3D; t: number; size: number; phi: number }[] = [];
  private seed: Mesh;
  private seedMat: MeshStandardMaterial;
  private underLight = new PointLight("#8fdcff", 0, 0.5, 2);
  private coreLight = new PointLight("#ffb45a", 0, 1.2, 2);
  private petalMat: MeshPhysicalMaterial;
  private petalUniforms = { uSeam: { value: 0 }, uRim: { value: 0 }, uVein: { value: 0 } };
  private floretUniforms = { uTime: { value: 0 }, uGlow: { value: 0 }, uIgnite: { value: 0 } };
  private textures: Texture[] = [];
  private curve = new CatmullRomCurve3([new Vector3(), new Vector3(0, 0.1, 0), new Vector3(0, 0.2, 0), new Vector3(0, 0.3, 0)]);

  constructor() {
    const petalTex = petalTexture();
    const bractTex = bractTexture();
    const leafTex = leafTexture();
    const husk = seedHuskTexture();
    husk.center.set(0.5, 0.5);
    husk.rotation = Math.PI / 2;
    this.textures.push(petalTex, bractTex, leafTex, husk);

    this.group.add(this.head);
    this.head.add(this.discGroup);

    /* ── seed head: a black-red dome of florets that ignites from the centre ── */
    const discGeo = new SphereGeometry(HEAD_R * 1.01, 56, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    discGeo.rotateX(Math.PI / 2);
    discGeo.scale(1, 1, DOME);
    this.disc = new Mesh(discGeo, new MeshStandardMaterial({ color: "#090302", roughness: 0.55, emissive: new Color("#4a0c02"), emissiveIntensity: 0.5 }));
    this.discGroup.add(this.disc);

    const backGeo = new SphereGeometry(HEAD_R * 1.0, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    backGeo.rotateX(-Math.PI / 2);
    backGeo.scale(1, 1, 0.42);
    const back = new Mesh(backGeo, new MeshPhysicalMaterial({ color: "#0a3f25", roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.2 }));
    this.discGroup.add(back);

    // Florets at the golden angle. Each carries its own light: a front that
    // runs out from the centre when the flower ignites, then waves along the
    // 21 and 34 spirals.
    const floretGeo = new CapsuleGeometry(0.0054, 0.004, 2, 7);
    floretGeo.rotateX(Math.PI / 2);
    const floretMat = new MeshStandardMaterial({ roughness: 0.3, metalness: 0.25 });
    floretMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.floretUniforms);
      sh.vertexShader = sh.vertexShader
        .replace(
          "#include <common>",
          `#include <common>
          uniform float uTime;
          uniform float uGlow;
          uniform float uIgnite;
          varying vec3 vGlow;`,
        )
        .replace(
          "#include <color_vertex>",
          `#include <color_vertex>
          {
            float fi = float(gl_InstanceID);
            float ur = sqrt((fi + 0.5) / ${SEED_COUNT}.0);
            float ring = pow(0.5 + 0.5 * sin(ur * 19.0 - uTime * 2.4), 6.0);
            float d21 = abs(mod(mod(fi, 21.0) - uTime * 2.6 + 10.5, 21.0) - 10.5);
            float d34 = abs(mod(mod(fi, 34.0) + uTime * 1.9 + 17.0, 34.0) - 17.0);
            float arms = exp(-d21 * d21 * 0.5) + 0.7 * exp(-d34 * d34 * 0.5);
            // white-hot at the heart, molten orange, then gold at the rim
            vec3 ember = mix(vec3(3.2, 1.9, 0.7), vec3(2.4, 0.7, 0.1), smoothstep(0.0, 0.45, ur));
            ember = mix(ember, vec3(2.6, 1.55, 0.45), smoothstep(0.75, 1.0, ur));
            float lit = smoothstep(ur - 0.02, ur + 0.12, uIgnite * 1.15);
            float front = exp(-pow((ur - uIgnite * 1.1) * 11.0, 2.0)) * (1.0 - smoothstep(0.85, 1.0, uIgnite));
            vGlow = ember * (uGlow * lit * (0.16 + 0.5 * ring + 0.85 * arms + 0.6 * exp(-ur * ur * 30.0)) + front * 2.2);
          }`,
        );
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vGlow;")
        .replace("#include <emissivemap_fragment>", "totalEmissiveRadiance = vGlow;");
    };
    this.florets = new InstancedMesh(floretGeo, floretMat, SEED_COUNT);
    this.florets.instanceMatrix.setUsage(DynamicDrawUsage);
    const fr = rng(17);
    const col = new Color();
    for (let i = 0; i < SEED_COUNT; i++) {
      const ur = Math.sqrt((i + 0.5) / SEED_COUNT);
      const a = i * GOLDEN_ANGLE;
      const x = ur * HEAD_R * Math.cos(a);
      const y = ur * HEAD_R * Math.sin(a);
      const c = DOME * HEAD_R;
      const z = c * Math.sqrt(Math.max(0, 1 - ur * ur)) + 0.002;
      const n = new Vector3(x / (HEAD_R * HEAD_R), y / (HEAD_R * HEAD_R), z / (c * c)).normalize();
      this.floretBase.push({ p: new Vector3(x, y, z), n: new Quaternion().setFromUnitVectors(Z_AXIS, n), s: 0.72 + 0.5 * ur });
      if (ur < 0.8) col.set(fr() < 0.5 ? "#2a0c03" : "#3d1204").offsetHSL(0, 0, (fr() - 0.5) * 0.04);
      else col.set(fr() < 0.6 ? "#c25a08" : "#f29a12").lerp(new Color("#2a0c03"), smooth(0.92, 0.8, ur) * 0.5);
      this.florets.setColorAt(i, col);
    }
    this.florets.count = 0;
    this.discGroup.add(this.florets);

    /* ── bracts: emerald leaflets that hold the bud shut ── */
    const bractGeo = bladeGeometry(0.085, 0.042, 0.4, 0.06, 9);
    this.bracts = new InstancedMesh(
      bractGeo,
      new MeshPhysicalMaterial({ map: bractTex, side: DoubleSide, roughness: 0.38, clearcoat: 0.8, sheen: 0.6, sheenColor: new Color("#ffd27a") }),
      34,
    );
    this.bracts.instanceMatrix.setUsage(DynamicDrawUsage);
    const br = rng(41);
    this.bractSpecs = Array.from({ length: 34 }, (_, k) => ({
      a: k * GOLDEN_ANGLE,
      scale: 0.85 + br() * 0.3,
      order: k / 34,
      twist: (br() - 0.5) * 0.3,
      jitter: -0.35 - br() * 0.25, // open tilt
      phase: br() * 6.28,
    }));
    this.head.add(this.bracts);

    /* ── petals: velvety, sunlit gold, with glowing margins ── */
    this.petalMat = new MeshPhysicalMaterial({
      map: petalTex,
      side: DoubleSide,
      roughness: 0.42,
      emissive: new Color("#ff8a0a"),
      emissiveMap: petalTex,
      emissiveIntensity: 0.2,
      sheen: 0.45,
      sheenRoughness: 0.5,
      sheenColor: new Color("#ffc65a"),
      clearcoat: 0.18,
      clearcoatRoughness: 0.4,
    });
    this.petalMat.onBeforeCompile = (sh) => {
      Object.assign(sh.uniforms, this.petalUniforms);
      sh.fragmentShader = sh.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
          uniform float uSeam;
          uniform float uRim;
          uniform float uVein;`,
        )
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>
          {
            float edge = smoothstep(0.34, 0.5, abs(vMapUv.x - 0.5));
            float tip = smoothstep(0.5, 1.0, vMapUv.y);
            float rib = exp(-pow((vMapUv.x - 0.5) * 16.0, 2.0)) * smoothstep(0.05, 0.5, vMapUv.y);
            float fres = pow(1.0 - abs(dot(normal, normalize(vViewPosition))), 3.0);
            totalEmissiveRadiance += vec3(2.6, 1.45, 0.5) * (edge * (0.35 + 0.65 * tip) * uSeam + fres * uRim + rib * uVein);
          }`,
        );
    };
    RINGS.forEach((ring, ri) => {
      const pr = rng(51 + ri);
      const all = Array.from({ length: ring.count }, (_, k) => ({
        a: (k / ring.count) * Math.PI * 2 + ring.off + (pr() - 0.5) * 0.06,
        scale: 0.9 + pr() * 0.2,
        order: pr() * 0.4 + ((k * 13) % ring.count) / ring.count * 0.6,
        twist: (pr() - 0.5) * 0.35,
        jitter: (k % 2 ? 1 : -1) * 0.05 + (pr() - 0.5) * 0.08,
        phase: pr() * 6.28,
      }));
      for (let vi = 0; vi < VARIANTS; vi++) {
        const specs = all.filter((_, k) => k % VARIANTS === vi);
        const geo = petalGeometry(ring.len, ring.wid, ring.cup, ring.arch, 3 + ri * 7 + vi, (vi ? 1 : -1) * (0.22 + 0.1 * ri));
        const mesh = new InstancedMesh(geo, this.petalMat, specs.length);
        mesh.instanceMatrix.setUsage(DynamicDrawUsage);
        this.petals.push({ mesh, ring: ri, specs });
        this.head.add(mesh);
      }
    });

    /* ── stem and leaves ── */
    this.stemMesh = new Mesh(
      this.stem.geometry,
      new MeshPhysicalMaterial({ color: "#0f6b3e", roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.15, emissive: new Color("#04301a"), emissiveIntensity: 0.5 }),
    );
    this.group.add(this.stemMesh);

    const leafGeo = leafGeometry();
    const leafMat = new MeshPhysicalMaterial({
      map: leafTex,
      alphaTest: 0.5,
      side: DoubleSide,
      roughness: 0.66,
      clearcoat: 0.1,
      clearcoatRoughness: 0.7,
      emissive: new Color("#ffb347"),
      emissiveMap: leafTex,
      emissiveIntensity: 0.08,
    });
    const leafSpecs = [0.14, 0.25, 0.36, 0.47, 0.58, 0.69, 0.79];
    leafSpecs.forEach((t, k) => {
      const pivot = new Object3D();
      pivot.add(new Mesh(leafGeo, leafMat));
      this.group.add(pivot);
      this.leaves.push({ pivot, t, size: lerp(0.42, 0.24, k / leafSpecs.length), phi: k * GOLDEN_ANGLE + 0.6 });
    });

    /* ── the single seed of the opening ── */
    this.seedMat = new MeshStandardMaterial({ map: husk, roughness: 0.35, emissive: new Color("#ffd08a"), emissiveMap: husk, emissiveIntensity: 0 });
    this.seed = new Mesh(new SphereGeometry(1, 28, 14), this.seedMat);
    this.seed.rotation.set(Math.PI / 2 - 0.5, 0.35, 0.9);
    this.seed.position.copy(this.seedPosition);
    this.group.add(this.seed);
    // light from under the water, then the seed's own fire
    this.underLight.position.set(0, -0.05, 0.01);
    this.group.add(this.underLight, this.coreLight);
  }

  update(s: HeroInput) {
    const k = s.snap ? 1 : 1 - Math.exp(-s.dt * (s.reduced ? 12 : 2.6));

    /* stem growth and the wind */
    const h = STEM_H * s.stem;
    const grow = 0.3 + 0.7 * s.stem;
    const sway = s.reduced ? 0 : 1;
    const wx = (Math.sin(s.time * 1.05) * 0.6 + Math.sin(s.time * 2.31 + 0.7) * 0.22) * 0.022 * sway * s.stem;
    const wz = Math.sin(s.time * 0.83 + 1.3) * 0.012 * sway * s.stem;

    /* the bud's own clock: a heartbeat while it charges, a breath in, then the burst */
    const openT = s.openT;
    const budded = openT < 0;
    const beat = budded ? 0.035 * s.pulse * s.charge : 0;
    const headScale = lerp(0.3, 1, s.head) * smooth(0.0, 0.12, s.stem) * (1 + beat) * (1 - 0.09 * s.inhale);

    /* heliotropism: turn the head smoothly toward the target */
    const top = _v2.set(wx, h, wz);
    const want = _v.copy(s.faceTarget).sub(top).normalize();
    this.facing.lerp(want, k).normalize();
    const F = this.facing;
    this.headCenter.copy(top).addScaledVector(F, 0.055 * headScale).addScaledVector(UP, 0.03 * headScale);

    _x.crossVectors(UP, F);
    if (_x.lengthSq() < 1e-6) _x.set(1, 0, 0);
    _x.normalize();
    _y.crossVectors(F, _x);
    _m.makeBasis(_x, _y, F);
    this.head.quaternion.setFromRotationMatrix(_m);
    this.head.position.copy(this.headCenter);
    this.head.scale.setScalar(Math.max(1e-4, headScale));
    this.head.visible = headScale > 0.01;

    const stemVisible = h > 0.02;
    this.stemMesh.visible = stemVisible;
    if (stemVisible) {
      const back = this.headCenter.clone().addScaledVector(F, -0.03 * headScale);
      const pts = this.curve.points;
      pts[0].set(0, -0.02, 0);
      pts[1].set(0.012 + wx * 0.15, h * 0.36, 0.004 + wz * 0.15);
      pts[2].set(-0.006 + wx * 0.55, h * 0.72, 0.01 + wz * 0.55);
      if (pts.length < 5) pts.push(new Vector3(), new Vector3());
      pts[3].copy(top).addScaledVector(F, -0.02 * headScale).addScaledVector(UP, -0.05 * headScale);
      pts[4].copy(back);
      if (pts.length > 5) pts.length = 5;
      this.curve.needsUpdate = true;
      this.stem.update(this.curve, 0.018 * grow, 0.0105 * grow);
    }

    /* leaves along the stem, spiralling at the golden angle */
    for (const L of this.leaves) {
      const g = clamp((s.stem - L.t * 0.85) / 0.18) * (0.35 + 0.65 * s.leaves);
      L.pivot.visible = stemVisible && g > 0.01;
      if (!L.pivot.visible) continue;
      this.curve.getPointAt(L.t, L.pivot.position);
      const flutter = s.reduced ? 0 : Math.sin(s.time * 1.7 + L.phi * 3) * 0.05;
      L.pivot.rotation.set(0, L.phi, 0.12 + flutter + (1 - g) * 1.1);
      L.pivot.scale.setScalar(L.size * g);
    }

    /* florets form inside the bud, one by one from the centre */
    const n = Math.min(SEED_COUNT, s.seeds);
    if (Math.abs(n - this.lastSeeds) > 1e-3) {
      this.lastSeeds = n;
      const last = Math.min(SEED_COUNT, Math.ceil(n));
      for (let i = 0; i < last; i++) {
        const b = this.floretBase[i];
        const pop = smooth(0, 1, n - i);
        _s.setScalar(b.s * (0.25 + 0.75 * pop));
        _m.compose(b.p, b.n, _s);
        this.florets.setMatrixAt(i, _m);
      }
      this.florets.count = last;
      this.florets.instanceMatrix.needsUpdate = true;
      if (this.florets.instanceColor) this.florets.instanceColor.needsUpdate = true;
    }

    /* the disc widens as the bud opens, and ignites from its heart outward */
    const discOpen = easeOut((openT - 0.02) / 0.5);
    const ds = lerp(0.5, 1, discOpen);
    this.discGroup.scale.set(ds, ds, lerp(0.7, 1, discOpen));
    this.floretUniforms.uTime.value = s.time;
    this.floretUniforms.uGlow.value = s.glow;
    this.floretUniforms.uIgnite.value = clamp((openT - 0.05) / 0.9);

    /* bracts hold the bud shut, then fling back */
    const bo = easeOut(openT / 0.4);
    this.bractSpecs.forEach((sp, i) => {
      const tilt = lerp(1.95 - sp.order * 0.5, sp.jitter, bo);
      this.placeLeaflet(this.bracts, i, sp.a, HEAD_R * lerp(0.62, 0.98, bo), -0.012, tilt, sp.twist, sp.scale * lerp(1.5, 1, bo));
    });
    this.bracts.instanceMatrix.needsUpdate = true;

    /* petals: furled to a point, then they spring open, outer ring first */
    const breathe = s.reduced ? 0 : s.life;
    this.petals.forEach(({ mesh, ring: ri, specs }) => {
      const ring = RINGS[ri];
      specs.forEach((sp, i) => {
        const e = spring((openT - ring.delay - sp.order * 0.16) / 0.6);
        const flutter = breathe * Math.sin(s.time * 1.2 + sp.phase) * 0.03;
        const tilt = lerp(ring.bud + sp.jitter * 0.6, ring.open + sp.jitter, e) + flutter;
        const e1 = Math.min(1, e);
        const rad = HEAD_R * ring.rad * lerp(0.42, 1, e1);
        const scale = sp.scale * lerp(0.78, 1, e1);
        // in the bud the petals cup inward (their depth flipped) and wrap the disc
        this.placeLeaflet(mesh, i, sp.a, rad, ring.z, tilt, sp.twist * e1, scale, lerp(-0.8, 1, e1));
      });
      mesh.instanceMatrix.needsUpdate = true;
    });
    // seams of light between the furled blades while it charges; gold edges and a lit midrib once open
    const open = clamp(openT / 0.6);
    const seam = budded ? s.charge * (0.45 + 1.3 * s.pulse) + s.inhale * 2.4 : 0;
    const flare = openT >= 0 ? Math.exp(-openT * 2.5) * 2.2 : 0;
    this.petalUniforms.uSeam.value = Math.max(seam, flare, 0.12 * open);
    this.petalUniforms.uRim.value = 0.1 + 0.3 * open + flare * 0.5 + (budded ? 0.3 * s.charge : 0);
    this.petalUniforms.uVein.value = 0.08 + 0.22 * open;
    this.petalMat.emissiveIntensity = 0.16 + s.backlight * 0.2 + (budded ? 0.25 * s.charge * s.pulse : 0);

    /* the seed: lit from beneath, then alight */
    const seedOn = 1 - smooth(0.0, 0.05, s.stem);
    this.seed.visible = seedOn > 0.01;
    this.seed.scale.set(0.0095 * seedOn, 0.024 * seedOn, 0.0058 * seedOn);
    this.seedMat.emissiveIntensity = s.ignite * 2.2 * seedOn + s.uplight * 0.25;
    this.underLight.intensity = s.uplight * 0.5;

    // the light rides from the seed up into the heart of the bud
    if (stemVisible) this.core.copy(this.headCenter).addScaledVector(F, 0.02 * headScale);
    else this.core.copy(this.seedPosition);
    const coreAmt = Math.max(s.ignite * seedOn, budded ? 0.15 + 0.6 * s.charge * (0.5 + 0.5 * s.pulse) + s.inhale : flare * 0.6);
    this.coreLight.intensity = coreAmt * 0.6;
    this.coreLight.position.copy(this.core).addScaledVector(F, stemVisible ? 0.12 : 0).add(_v.set(0, stemVisible ? 0 : 0.03, 0));
  }

  /** Bract or petal i around the rim: rotate to its angle, tilt forward/back. */
  private placeLeaflet(mesh: InstancedMesh, i: number, a: number, radius: number, z: number, tilt: number, twist: number, scale: number, depth = 1) {
    _v.set(Math.cos(a) * radius, Math.sin(a) * radius, z);
    _q.setFromAxisAngle(Z_AXIS, a - Math.PI / 2);
    _q2.setFromAxisAngle(X_AXIS, tilt);
    _q.multiply(_q2);
    _q2.setFromAxisAngle(Y_AXIS, twist);
    _q.multiply(_q2);
    const sc = Math.max(1e-4, scale);
    _s.set(sc, sc, sc * (Math.abs(depth) < 0.05 ? 0.05 : depth));
    _m.compose(_v, _q, _s);
    mesh.setMatrixAt(i, _m);
  }

  dispose() {
    this.group.traverse((o) => {
      const m = o as Mesh;
      m.geometry?.dispose();
      const mat = m.material as MeshStandardMaterial | MeshStandardMaterial[] | undefined;
      if (Array.isArray(mat)) mat.forEach((x) => x.dispose());
      else mat?.dispose();
    });
    this.stem.geometry.dispose();
    this.textures.forEach((t) => t.dispose());
  }
}
