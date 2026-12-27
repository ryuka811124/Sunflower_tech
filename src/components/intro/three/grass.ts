import { BufferAttribute, BufferGeometry, Color, DoubleSide, Euler, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, Vector3 } from "three";
import { rng } from "../timeline";
import { terrainHeight } from "./noise";
import { applyWind } from "./wind";

/** One tapered blade, 1 m tall before scaling; colour darkens toward the root. */
function bladeGeometry() {
  const pos = new Float32Array([-0.5, 0, 0, 0.5, 0, 0, -0.32, 0.45, 0.02, 0.32, 0.45, 0.02, 0, 1, 0.08]);
  const col = new Float32Array([0.09, 0.14, 0.05, 0.09, 0.14, 0.05, 0.22, 0.33, 0.11, 0.22, 0.33, 0.11, 0.46, 0.56, 0.22]);
  // Normals lean up, as on a lawn: the blades read as a lit surface, not as cards.
  const nrm = new Float32Array([0, 0.7, 0.7, 0, 0.7, 0.7, 0, 0.8, 0.6, 0, 0.8, 0.6, 0, 0.9, 0.4]);
  const g = new BufferGeometry();
  g.setAttribute("position", new BufferAttribute(pos, 3));
  g.setAttribute("color", new BufferAttribute(col, 3));
  g.setAttribute("normal", new BufferAttribute(nrm, 3));
  g.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4]);
  return g;
}

export function createGrass(low: boolean) {
  const geo = bladeGeometry();
  const mat = new MeshStandardMaterial({ vertexColors: true, side: DoubleSide, roughness: 0.85 });
  applyWind(mat, { height: 0.5, amount: 0.09 });
  const total = low ? 12000 : 34000;
  const mesh = new InstancedMesh(geo, mat, total);
  const r = rng(303);
  const m = new Matrix4();
  const q = new Quaternion();
  const s = new Vector3();
  const p = new Vector3();
  const e = new Euler();
  const c = new Color();
  let n = 0;
  while (n < total) {
    let x: number;
    let z: number;
    if (r() < 0.72) {
      x = (r() * 2 - 1) * 5.2;
      z = -3.8 + r() * 12;
    } else {
      x = (r() * 2 - 1) * 2.2;
      z = -4 - Math.pow(r(), 0.7) * 26;
    }
    const d = Math.hypot(x, z);
    if (d < 0.42) continue; // the bare soil where the seed lies
    // short, trodden grass around the flower so the camera can see the sprout
    const near = 0.22 + 0.78 * Math.min(1, Math.max(0, (d - 0.5) / 2.6));
    const h = (0.16 + Math.pow(r(), 1.6) * 0.42) * near;
    q.setFromEuler(e.set((r() - 0.5) * 0.5, r() * Math.PI * 2, (r() - 0.5) * 0.5));
    s.set(0.008 + r() * 0.008, h, 1);
    m.compose(p.set(x, terrainHeight(x, z), z), q, s);
    mesh.setMatrixAt(n, m);
    const dry = r();
    mesh.setColorAt(n, dry > 0.9 ? c.setRGB(1.35, 1.2, 0.75) : c.setRGB(0.85 + r() * 0.3, 0.9 + r() * 0.25, 0.85 + r() * 0.2));
    n++;
  }
  mesh.receiveShadow = true;
  mesh.computeBoundingSphere();
  return {
    mesh,
    dispose() {
      geo.dispose();
      mat.dispose();
    },
  };
}
