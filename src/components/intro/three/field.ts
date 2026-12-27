import {
  BufferAttribute,
  BufferGeometry,
  Color,
  CylinderGeometry,
  DoubleSide,
  Group,
  InstancedMesh,
  Matrix4,
  MeshStandardMaterial,
  Quaternion,
  Vector3,
  type Texture,
} from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { GOLDEN_ANGLE, rng } from "../timeline";
import { fbm, terrainHeight } from "./noise";
import { FIELD, inClearing, onPath } from "./terrain";
import { applyWind } from "./wind";

/* ───────── low-poly geometry for the thousands of field plants ───────── */

function colored(g: BufferGeometry, hex: string, jitter = 0, seed = 1) {
  const gg = g.index ? g.toNonIndexed() : g;
  gg.deleteAttribute("uv");
  const n = gg.attributes.position.count;
  const c = new Float32Array(n * 3);
  const base = new Color(hex);
  const r = rng(seed);
  const tmp = new Color();
  for (let i = 0; i < n; i += 3) {
    tmp.copy(base).offsetHSL((r() - 0.5) * jitter * 0.1, 0, (r() - 0.5) * jitter * 0.2);
    for (let k = 0; k < 3; k++) {
      c[(i + k) * 3] = tmp.r;
      c[(i + k) * 3 + 1] = tmp.g;
      c[(i + k) * 3 + 2] = tmp.b;
    }
  }
  gg.setAttribute("color", new BufferAttribute(c, 3));
  return gg;
}

/** Flower head facing +z: dark disc, two rings of petals, green back. ~70 triangles. */
function fieldHeadGeometry() {
  const parts: BufferGeometry[] = [];
  // disc (front face only) and back
  const disc = new CylinderGeometry(0.1, 0.1, 0.0, 12, 1, true);
  const front = new BufferGeometry();
  {
    const pos: number[] = [];
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * Math.PI * 2;
      const a1 = ((i + 1) / 12) * Math.PI * 2;
      pos.push(0, 0, 0.03, Math.cos(a0) * 0.1, Math.sin(a0) * 0.1, 0.012, Math.cos(a1) * 0.1, Math.sin(a1) * 0.1, 0.012);
    }
    front.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    front.computeVertexNormals();
  }
  disc.dispose();
  parts.push(colored(front, "#2a170b", 0.6, 2));
  const back = new BufferGeometry();
  {
    const pos: number[] = [];
    for (let i = 0; i < 12; i++) {
      const a0 = (i / 12) * Math.PI * 2;
      const a1 = ((i + 1) / 12) * Math.PI * 2;
      pos.push(0, 0, -0.06, Math.cos(a1) * 0.102, Math.sin(a1) * 0.102, 0.008, Math.cos(a0) * 0.102, Math.sin(a0) * 0.102, 0.008);
    }
    back.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    back.computeVertexNormals();
  }
  parts.push(colored(back, "#3b5a24", 0.4, 3));
  // petals: diamond quads at the golden angle
  const petals = new BufferGeometry();
  {
    const pos: number[] = [];
    const r = rng(9);
    const ring = (count: number, r0: number, len: number, w: number, z0: number, off: number) => {
      for (let k = 0; k < count; k++) {
        const a = k * GOLDEN_ANGLE + off;
        const ca = Math.cos(a);
        const sa = Math.sin(a);
        const L = len * (0.85 + r() * 0.3);
        const p = (rad: number, side: number, z: number) => [ca * rad - sa * side, sa * rad + ca * side, z];
        const b = p(r0, 0, z0);
        const ml = p(r0 + L * 0.45, -w, z0 + 0.01);
        const mr = p(r0 + L * 0.45, w, z0 + 0.01);
        const t = p(r0 + L, 0, z0 + 0.02 - r() * 0.03);
        pos.push(...b, ...mr, ...ml, ...ml, ...mr, ...t);
      }
    };
    ring(21, 0.085, 0.12, 0.022, 0.01, 0);
    ring(13, 0.08, 0.105, 0.02, 0.004, GOLDEN_ANGLE / 2);
    petals.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    petals.computeVertexNormals();
  }
  parts.push(colored(petals, "#f0ac10", 1.2, 4));
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
}

/** Stem (1.6 m) with four simple leaves; uses the leaf texture's alpha cut-out. */
function fieldPlantGeometry() {
  const parts: BufferGeometry[] = [];
  const stem = new CylinderGeometry(0.011, 0.017, 1.6, 5, 3, true).toNonIndexed();
  stem.translate(0, 0.8, 0);
  const suv = stem.attributes.uv as BufferAttribute;
  for (let i = 0; i < suv.count; i++) suv.setXY(i, 0.05, 0.5); // the solid petiole strip of the leaf texture
  parts.push(stem);
  const leaf = (h: number, phi: number, size: number) => {
    const SU = 3;
    const SV = 2;
    const pos: number[] = [];
    const uv: number[] = [];
    const grid: [number, number, number, number, number][] = [];
    for (let i = 0; i <= SU; i++) {
      for (let j = 0; j <= SV; j++) {
        const u = i / SU;
        const v = j / SV - 0.5;
        const x = u * size;
        const y = (0.2 * u - 0.45 * u * u + 0.12 * Math.abs(v)) * size;
        const z = v * 0.5 * size;
        const c = Math.cos(phi);
        const s = Math.sin(phi);
        grid.push([x * c + z * s, h + y, -x * s + z * c, u, v + 0.5]);
      }
    }
    const at = (i: number, j: number) => grid[i * (SV + 1) + j];
    for (let i = 0; i < SU; i++) {
      for (let j = 0; j < SV; j++) {
        for (const [a, b] of [
          [i, j],
          [i, j + 1],
          [i + 1, j],
          [i, j + 1],
          [i + 1, j + 1],
          [i + 1, j],
        ]) {
          const g = at(a, b);
          pos.push(g[0], g[1], g[2]);
          uv.push(g[3], g[4]);
        }
      }
    }
    const g = new BufferGeometry();
    g.setAttribute("position", new BufferAttribute(new Float32Array(pos), 3));
    g.setAttribute("uv", new BufferAttribute(new Float32Array(uv), 2));
    g.computeVertexNormals();
    return g;
  };
  parts.push(leaf(0.45, 0.3, 0.34), leaf(0.72, 0.3 + GOLDEN_ANGLE, 0.32), leaf(0.98, 0.3 + 2 * GOLDEN_ANGLE, 0.28), leaf(1.22, 0.3 + 3 * GOLDEN_ANGLE, 0.24));
  const g = mergeGeometries(parts)!;
  parts.forEach((p) => p.dispose());
  return g;
}

/* ───────── the field ───────── */

export function createField(leafTex: Texture, sunAzimuth: number, low: boolean) {
  const group = new Group();
  const headGeo = fieldHeadGeometry();
  const plantGeo = fieldPlantGeometry();
  const headMat = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.68 });
  const plantMat = new MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: DoubleSide, roughness: 0.8 });
  applyWind(headMat, { height: 1, amount: 0.07, rigid: true });
  applyWind(plantMat, { height: 1.6, amount: 0.07 });

  const r = rng(101);
  const rowGap = low ? 0.95 : 0.76;
  const step = low ? 0.46 : 0.34;
  const xHalf = low ? 18 : FIELD.xHalf;
  const zFar = low ? -40 : FIELD.zFar;
  const zNear = low ? 14 : FIELD.zNear;

  // Split into chunks so whole blocks behind the camera are culled.
  const CH = 12;
  const chunks = new Map<string, { plant: Matrix4[]; head: Matrix4[] }>();
  const m = new Matrix4();
  const q = new Quaternion();
  const s = new Vector3();
  const p = new Vector3();
  const F = new Vector3();
  const X = new Vector3();
  const Y = new Vector3();
  const UP = new Vector3(0, 1, 0);

  for (let x = -xHalf; x <= xHalf; x += rowGap) {
    for (let z = zNear; z >= zFar; z -= step) {
      const px = x + (r() - 0.5) * 0.12 + Math.sin(z * 0.05) * 0.1;
      const pz = z + (r() - 0.5) * 0.12;
      if (onPath(px) || inClearing(px, pz) || Math.hypot(px, pz) < 1.4) continue;
      if (r() < 0.05) continue;
      const vigour = 0.9 + 0.16 * fbm(px * 0.08, pz * 0.08) + (r() - 0.5) * 0.24;
      const sc = Math.max(0.68, vigour);
      const y = terrainHeight(px, pz);
      // plant
      q.setFromAxisAngle(UP, r() * Math.PI * 2);
      s.setScalar(sc);
      m.compose(p.set(px, y, pz), q, s);
      const key = `${Math.floor(px / CH)},${Math.floor(pz / CH)}`;
      if (!chunks.has(key)) chunks.set(key, { plant: [], head: [] });
      const c = chunks.get(key)!;
      c.plant.push(m.clone());
      // head: faces east, toward the sunrise, each with its own small deviation
      const yaw = sunAzimuth + (r() - 0.5) * 0.9;
      const pitch = r() < 0.12 ? -0.35 + r() * 0.3 : 0.05 + r() * 0.45; // a few heavy heads nod down
      F.set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch));
      X.crossVectors(UP, F).normalize();
      Y.crossVectors(F, X);
      m.makeBasis(X, Y, F);
      q.setFromRotationMatrix(m);
      s.setScalar(sc * (0.9 + r() * 0.35));
      p.set(px, y + 1.6 * sc, pz).addScaledVector(F, 0.05);
      m.compose(p, q, s);
      c.head.push(m.clone());
    }
  }

  let count = 0;
  const tint = new Color();
  for (const c of chunks.values()) {
    const plants = new InstancedMesh(plantGeo, plantMat, c.plant.length);
    const heads = new InstancedMesh(headGeo, headMat, c.head.length);
    c.plant.forEach((mm, i) => plants.setMatrixAt(i, mm));
    c.head.forEach((mm, i) => {
      heads.setMatrixAt(i, mm);
      heads.setColorAt(i, tint.setRGB(1, 0.92 + r() * 0.08, 0.85 + r() * 0.15));
    });
    plants.computeBoundingSphere();
    heads.computeBoundingSphere();
    // Plants near the hero cast shadows onto the grass; the rest do not.
    group.add(plants, heads);
    count += c.plant.length;
  }

  return {
    group,
    count,
    dispose() {
      headGeo.dispose();
      plantGeo.dispose();
      headMat.dispose();
      plantMat.dispose();
    },
  };
}
