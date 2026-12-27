import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  CapsuleGeometry,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  DynamicDrawUsage,
  Group,
  InstancedMesh,
  Line,
  LineBasicMaterial,
  LineSegments,
  Matrix4,
  Mesh,
  MeshDepthMaterial,
  MeshStandardMaterial,
  Object3D,
  PointLight,
  Quaternion,
  RGBADepthPacking,
  SphereGeometry,
  Sprite,
  SpriteMaterial,
  Vector3,
  type Texture,
} from "three";
import { GOLDEN_ANGLE, SEED_COUNT, clamp, lerp, rng, smooth } from "../timeline";
import { bractTexture, glowTexture, labelTexture, leafTexture, petalTexture, seedHuskTexture } from "./textures";

/* Real-world scale, in metres. */
export const HEAD_R = 0.165;
export const STEM_H = 1.72;
const DOME = 0.16; // depth of the seed-head dome relative to its radius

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
const Z_AXIS = new Vector3(0, 0, 1);

/** A ray floret: base at the origin, pointing along +y, front face +z. */
export function petalGeometry(length: number, width: number, cup: number, droop: number, seed = 1) {
  const SL = 12;
  const SW = 6;
  const r = rng(seed);
  const wob = r() * 6;
  const pos: number[] = [];
  const uv: number[] = [];
  const idx: number[] = [];
  for (let i = 0; i <= SL; i++) {
    const u = i / SL;
    const hw = (width / 2) * (0.2 * (1 - u) + 0.95 * Math.pow(Math.sin(Math.PI * Math.min(1, u * 0.97 + 0.03)), 0.62)) * (1 - 0.18 * u);
    for (let j = 0; j <= SW; j++) {
      const v = (j / SW) * 2 - 1;
      const x = v * hw;
      const y = u * length;
      const z = cup * width * v * v * Math.sin(Math.PI * Math.min(1, u * 1.2)) - droop * length * u * u + 0.003 * Math.sin(u * 9 + wob) * Math.abs(v);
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
  open: number; // tilt when fully open (rad)
  scale: number;
  order: number;
  twist: number;
}

export interface HeroInput {
  time: number;
  dt: number;
  stem: number;
  head: number;
  bracts: number;
  leaves: number;
  seeds: number;
  lattice: number;
  angleGuide: number;
  bloom: number;
  opening: number; // 1 while the single seed is on screen
  night: number;
  faceTarget: Vector3; // world point the head turns toward
  backlight: number; // 0..1 how much the sun shines through the petals
  reduced: boolean;
  snap?: boolean;
}

export class HeroSunflower {
  group = new Group();
  head = new Group();
  headCenter = new Vector3(0, 0.02, 0);
  facing = new Vector3(0, 0.3, 1).normalize();

  private florets: InstancedMesh;
  private floretBase: { p: Vector3; n: Quaternion; s: number }[] = [];
  private lastSeeds = -1;
  private petals: InstancedMesh[] = [];
  private petalSpecs: PetalSpec[][] = [];
  private bracts: InstancedMesh;
  private bractSpecs: PetalSpec[];
  private disc: Mesh;
  private back: Mesh;
  private stem = new TaperTube();
  private stemMesh: Mesh;
  private leaves: { pivot: Object3D; t: number; size: number; phi: number }[] = [];
  private seed: Mesh;
  private seedMat: MeshStandardMaterial;
  private seedGlow: Sprite;
  private seedLight: PointLight;
  private lattice: LineSegments[] = [];
  private guide: Line;
  private guideArc: Line;
  private guideLabel: Sprite;
  private petalMat: MeshStandardMaterial;
  private textures: Texture[] = [];
  private curve = new CatmullRomCurve3([new Vector3(), new Vector3(0, 0.1, 0), new Vector3(0, 0.2, 0), new Vector3(0, 0.3, 0)]);

  constructor(monoFont: string) {
    const petalTex = petalTexture();
    const bractTex = bractTexture();
    const leafTex = leafTexture();
    const husk = seedHuskTexture();
    husk.center.set(0.5, 0.5);
    husk.rotation = Math.PI / 2;
    const glow = glowTexture();
    this.textures.push(petalTex, bractTex, leafTex, husk, glow);

    this.group.add(this.head);

    /* ── seed head ── */
    const discGeo = new SphereGeometry(HEAD_R * 1.01, 56, 14, 0, Math.PI * 2, 0, Math.PI / 2);
    discGeo.rotateX(Math.PI / 2);
    discGeo.scale(1, 1, DOME);
    this.disc = new Mesh(discGeo, new MeshStandardMaterial({ color: "#1c160b", roughness: 0.95 }));
    this.disc.receiveShadow = true;
    this.disc.castShadow = true;
    this.head.add(this.disc);

    const backGeo = new SphereGeometry(HEAD_R * 1.0, 48, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    backGeo.rotateX(-Math.PI / 2);
    backGeo.scale(1, 1, 0.42);
    this.back = new Mesh(backGeo, new MeshStandardMaterial({ color: "#3d5a25", roughness: 0.8 }));
    this.back.castShadow = true;
    this.head.add(this.back);

    // Florets: one capsule per seed, at the golden angle, on the domed disc.
    const floretGeo = new CapsuleGeometry(0.0054, 0.004, 2, 7);
    floretGeo.rotateX(Math.PI / 2);
    this.florets = new InstancedMesh(floretGeo, new MeshStandardMaterial({ roughness: 0.42 }), SEED_COUNT);
    this.florets.instanceMatrix.setUsage(DynamicDrawUsage);
    this.florets.castShadow = false;
    this.florets.receiveShadow = true;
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
      // centre: green, closed florets → dark brown seeds → outer ring of open florets with pollen
      if (ur < 0.2) col.set("#6f7128").lerp(new Color("#3a3215"), ur / 0.2);
      else if (ur < 0.8) col.set(fr() < 0.5 ? "#4b2a15" : "#5e3619").offsetHSL(0, 0, (fr() - 0.5) * 0.06);
      else col.set(fr() < 0.6 ? "#a86a14" : "#d8a021").lerp(new Color("#2e1a0d"), smooth(0.92, 0.8, ur) * 0.5);
      this.florets.setColorAt(i, col);
    }
    this.florets.count = 0;
    this.head.add(this.florets);

    /* ── bracts and petals ── */
    const bractGeo = petalGeometry(0.085, 0.042, 0.25, 0.1, 9);
    this.bracts = new InstancedMesh(
      bractGeo,
      new MeshStandardMaterial({ map: bractTex, side: DoubleSide, roughness: 0.75 }),
      34,
    );
    this.bracts.castShadow = true;
    const br = rng(41);
    this.bractSpecs = Array.from({ length: 34 }, (_, k) => ({
      a: k * GOLDEN_ANGLE,
      open: -0.35 - br() * 0.25,
      scale: 0.85 + br() * 0.3,
      order: k / 34,
      twist: (br() - 0.5) * 0.3,
    }));
    this.head.add(this.bracts);

    this.petalMat = new MeshStandardMaterial({
      map: petalTex,
      side: DoubleSide,
      roughness: 0.5,
      emissive: new Color("#ff9d1c"),
      emissiveMap: petalTex,
      emissiveIntensity: 0,
    });
    const petalDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking });
    const rings: [number, number, number, number][] = [
      // count, length, width, angle offset
      [34, 0.15, 0.048, 0],
      [21, 0.132, 0.044, GOLDEN_ANGLE / 2],
    ];
    rings.forEach(([count, len, wid, off], ri) => {
      const geo = petalGeometry(len, wid, 0.3, 0.16, 3 + ri);
      const mesh = new InstancedMesh(geo, this.petalMat, count);
      mesh.customDepthMaterial = petalDepth;
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.instanceMatrix.setUsage(DynamicDrawUsage);
      const pr = rng(51 + ri);
      this.petalSpecs.push(
        Array.from({ length: count }, (_, k) => ({
          a: k * GOLDEN_ANGLE + off + (pr() - 0.5) * 0.06,
          open: 0.12 + pr() * 0.16 + ri * 0.12,
          scale: 0.9 + pr() * 0.2,
          order: pr() * 0.35 + (k / count) * 0.65,
          twist: (pr() - 0.5) * 0.35,
        })),
      );
      this.petals.push(mesh);
      this.head.add(mesh);
    });

    /* ── stem and leaves ── */
    this.stemMesh = new Mesh(this.stem.geometry, new MeshStandardMaterial({ color: "#4c7a2e", roughness: 0.7 }));
    this.stemMesh.castShadow = true;
    this.stemMesh.receiveShadow = true;
    this.group.add(this.stemMesh);

    const leafGeo = leafGeometry();
    const leafMat = new MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: DoubleSide, roughness: 0.78 });
    const leafDepth = new MeshDepthMaterial({ depthPacking: RGBADepthPacking, map: leafTex, alphaTest: 0.5 });
    const leafSpecs = [0.14, 0.25, 0.36, 0.47, 0.58, 0.69, 0.79];
    leafSpecs.forEach((t, k) => {
      const pivot = new Object3D();
      const leaf = new Mesh(leafGeo, leafMat);
      leaf.customDepthMaterial = leafDepth;
      leaf.castShadow = true;
      leaf.receiveShadow = true;
      pivot.add(leaf);
      this.group.add(pivot);
      this.leaves.push({ pivot, t, size: lerp(0.42, 0.24, k / leafSpecs.length), phi: k * GOLDEN_ANGLE + 0.6 });
    });

    /* ── the single seed of the opening ── */
    this.seedMat = new MeshStandardMaterial({ map: husk, roughness: 0.6, emissive: new Color("#ff9a3c"), emissiveIntensity: 0 });
    this.seed = new Mesh(new SphereGeometry(1, 28, 14), this.seedMat);
    this.seed.scale.set(0.0085, 0.02, 0.005);
    this.seed.rotation.set(Math.PI / 2 - 0.5, 0.35, 0.9);
    this.seed.position.set(0.0, 0.004, 0.0);
    this.seed.castShadow = true;
    this.group.add(this.seed);
    this.seedGlow = new Sprite(
      new SpriteMaterial({ map: glow, color: "#ffc070", transparent: true, blending: AdditiveBlending, depthWrite: false }),
    );
    this.seedGlow.scale.setScalar(0.08);
    this.seedGlow.position.set(0, 0.02, 0);
    this.group.add(this.seedGlow);
    this.seedLight = new PointLight("#ffb05a", 0, 0.6, 2);
    this.seedLight.position.set(0.05, 0.12, 0.05);
    this.group.add(this.seedLight);

    /* ── the 137.5° overlay: parastichy spirals and the golden-angle guide ── */
    const lineMat = (color: string) =>
      new LineBasicMaterial({ color, transparent: true, opacity: 0, blending: AdditiveBlending, depthWrite: false });
    for (const [step, color] of [
      [21, "#ffd34d"],
      [34, "#fff1cf"],
    ] as const) {
      const pts: number[] = [];
      for (let i = 0; i + step < SEED_COUNT; i++) {
        const a = this.floretBase[i].p;
        const b = this.floretBase[i + step].p;
        pts.push(a.x, a.y, a.z + 0.009, b.x, b.y, b.z + 0.009);
      }
      const g = new BufferGeometry();
      g.setAttribute("position", new BufferAttribute(new Float32Array(pts), 3));
      const ls = new LineSegments(g, lineMat(color));
      ls.renderOrder = 2;
      this.lattice.push(ls);
      this.head.add(ls);
    }
    const guideGeo = new BufferGeometry();
    guideGeo.setAttribute("position", new BufferAttribute(new Float32Array(9), 3));
    this.guide = new Line(guideGeo, lineMat("#ffd34d"));
    const arcGeo = new BufferGeometry();
    arcGeo.setAttribute("position", new BufferAttribute(new Float32Array(33 * 3), 3));
    this.guideArc = new Line(arcGeo, lineMat("#ffd34d"));
    this.guideLabel = new Sprite(
      new SpriteMaterial({ map: labelTexture("137.508°", monoFont), transparent: true, depthWrite: false, opacity: 0 }),
    );
    this.textures.push((this.guideLabel.material as SpriteMaterial).map!);
    this.guideLabel.scale.set(0.12, 0.03, 1);
    this.guide.renderOrder = this.guideArc.renderOrder = this.guideLabel.renderOrder = 3;
    this.head.add(this.guide, this.guideArc, this.guideLabel);
  }

  update(s: HeroInput) {
    const k = s.snap ? 1 : 1 - Math.exp(-s.dt * (s.reduced ? 12 : 2.6));

    /* stem growth and the wind */
    const h = STEM_H * s.stem;
    const grow = 0.3 + 0.7 * s.stem;
    const sway = s.reduced ? 0 : 1;
    const wx = (Math.sin(s.time * 1.05) * 0.6 + Math.sin(s.time * 2.31 + 0.7) * 0.22) * 0.022 * sway * s.stem;
    const wz = Math.sin(s.time * 0.83 + 1.3) * 0.012 * sway * s.stem;

    /* heliotropism: turn the head smoothly toward the target */
    const headScale = lerp(0.3, 1, s.head) * smooth(0.0, 0.12, s.stem);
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

    /* florets (seeds) appear one by one from the centre */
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

    /* bracts: a closed green bud that opens back */
    const bo = s.bracts;
    this.bractSpecs.forEach((sp, i) => {
      const o = smooth(sp.order * 0.3, 0.7 + sp.order * 0.3, bo);
      const tilt = lerp(1.95 - sp.order * 0.5, sp.open, o);
      this.placeLeaflet(this.bracts, i, sp, HEAD_R * 0.98, -0.012, tilt, sp.scale * lerp(1.6, 1, o));
    });
    this.bracts.instanceMatrix.needsUpdate = true;

    /* petals: tucked behind until the bloom, then unfold one by one */
    this.petals.forEach((mesh, ri) => {
      this.petalSpecs[ri].forEach((sp, i) => {
        const e = clamp(s.bloom * 1.6 - sp.order * 0.6);
        const ee = 1 - Math.pow(1 - e, 3);
        const pre = smooth(0.5, 1, s.bracts) * 0.3;
        const scale = (pre + (1 - pre) * ee) * sp.scale;
        const tilt = lerp(-1.05, sp.open, ee);
        this.placeLeaflet(mesh, i, sp, HEAD_R * (0.94 - ri * 0.03), -0.004 + ri * 0.003, tilt, scale);
      });
      mesh.instanceMatrix.needsUpdate = true;
      mesh.visible = s.bracts > 0.3;
    });
    this.petalMat.emissiveIntensity = s.backlight * 0.35;

    /* the opening seed and its glow */
    const seedOn = 1 - smooth(0.0, 0.05, s.stem);
    this.seed.visible = seedOn > 0.01;
    this.seed.scale.set(0.0095 * seedOn, 0.024 * seedOn, 0.0058 * seedOn);
    const pulse = s.reduced ? 1 : 0.8 + 0.2 * Math.sin(s.time * 2.1);
    const glowAmt = Math.max(s.opening, seedOn * 0.6) * s.night;
    (this.seedGlow.material as SpriteMaterial).opacity = glowAmt * 0.12 * pulse;
    this.seedMat.emissiveIntensity = glowAmt * 0.035 * pulse;
    this.seedGlow.visible = glowAmt > 0.01;
    this.seedGlow.position.copy(stemVisible ? this.headCenter : this.seed.position).y += 0.015;
    this.seedGlow.scale.setScalar(0.05 + 0.015 * pulse);
    this.seedLight.intensity = glowAmt * 0.045 * pulse;
    this.seedLight.position.copy(this.seedGlow.position).add(_v.set(0.04, 0.1, 0.05));

    /* overlay for the "design" chapter */
    const last = Math.min(SEED_COUNT, Math.ceil(n));
    this.lattice.forEach((ls, i) => {
      const step = i === 0 ? 21 : 34;
      ls.geometry.setDrawRange(0, Math.max(0, last - step) * 2);
      (ls.material as LineBasicMaterial).opacity = s.lattice * 0.45;
      ls.visible = s.lattice > 0.01;
    });
    const showGuide = s.angleGuide > 0.01 && last > 3;
    this.guide.visible = this.guideArc.visible = this.guideLabel.visible = showGuide;
    if (showGuide) this.updateGuide(last, s.angleGuide);
  }

  /** Bract or petal i around the rim: rotate to its angle, tilt forward/back. */
  private placeLeaflet(mesh: InstancedMesh, i: number, sp: PetalSpec, radius: number, z: number, tilt: number, scale: number) {
    _v.set(Math.cos(sp.a) * radius, Math.sin(sp.a) * radius, z);
    _q.setFromAxisAngle(Z_AXIS, sp.a - Math.PI / 2);
    _q2.setFromAxisAngle(X_AXIS, tilt);
    _q.multiply(_q2);
    _q2.setFromAxisAngle(_y.set(0, 1, 0), sp.twist);
    _q.multiply(_q2);
    _s.setScalar(Math.max(1e-4, scale));
    _m.compose(_v, _q, _s);
    mesh.setMatrixAt(i, _m);
  }

  private updateGuide(last: number, alpha: number) {
    const a0 = this.floretBase[last - 2].p;
    const a1 = this.floretBase[last - 1].p;
    const ang0 = Math.atan2(a0.y, a0.x);
    const ang1 = Math.atan2(a1.y, a1.x);
    const z = DOME * HEAD_R + 0.012;
    const ray = HEAD_R * 1.32;
    const gp = this.guide.geometry.attributes.position as BufferAttribute;
    gp.setXYZ(0, Math.cos(ang0) * ray, Math.sin(ang0) * ray, z);
    gp.setXYZ(1, 0, 0, z);
    gp.setXYZ(2, Math.cos(ang1) * ray, Math.sin(ang1) * ray, z);
    gp.needsUpdate = true;
    let d = ang1 - ang0;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const ap = this.guideArc.geometry.attributes.position as BufferAttribute;
    const ar = HEAD_R * 1.18;
    for (let i = 0; i <= 32; i++) {
      const a = ang0 + (d * i) / 32;
      ap.setXYZ(i, Math.cos(a) * ar, Math.sin(a) * ar, z);
    }
    ap.needsUpdate = true;
    this.guideLabel.position.set(HEAD_R * 1.05, HEAD_R * 1.3, z);
    (this.guide.material as LineBasicMaterial).opacity = alpha;
    (this.guideArc.material as LineBasicMaterial).opacity = alpha;
    (this.guideLabel.material as SpriteMaterial).opacity = alpha;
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
