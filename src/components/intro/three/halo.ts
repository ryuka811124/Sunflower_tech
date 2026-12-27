import {
  AdditiveBlending,
  BufferAttribute,
  BufferGeometry,
  Color,
  DoubleSide,
  Group,
  Mesh,
  MeshBasicMaterial,
  RingGeometry,
  SphereGeometry,
} from "three";
import { GOLDEN_ANGLE } from "../timeline";

/**
 * A fine gold astrolabe behind the flower head: hairline rings, ticks set
 * at the golden angle (so their spacing never repeats), and two tilted
 * orbits with a bead of light travelling on each. Lives in the head's own
 * space, so it turns with the flower.
 */
export function createHalo() {
  const group = new Group();
  const gold = new Color(2.6, 1.7, 0.75);
  const mat = (o = 1) =>
    new MeshBasicMaterial({ color: gold, transparent: true, opacity: o, blending: AdditiveBlending, depthWrite: false, side: DoubleSide });
  const materials: MeshBasicMaterial[] = [];
  const geometries: BufferGeometry[] = [];
  const add = (g: BufferGeometry, o: number) => {
    const m = mat(o);
    materials.push(m);
    geometries.push(g);
    const mesh = new Mesh(g, m);
    mesh.renderOrder = 1;
    return mesh;
  };

  const flat = new Group();
  flat.position.z = -0.03;
  group.add(flat);
  const rings = [
    [0.34, 0.0016, 0.9],
    [0.372, 0.0009, 0.55],
    [0.47, 0.0012, 0.5],
  ] as const;
  for (const [r, w, o] of rings) flat.add(add(new RingGeometry(r - w, r + w, 256, 1), o));

  // ticks at the golden angle between the inner rings
  const ticks: number[] = [];
  const N = 89;
  for (let i = 0; i < N; i++) {
    const a = i * GOLDEN_ANGLE;
    const long = i % 8 === 0;
    const r0 = 0.344;
    const r1 = long ? 0.39 : 0.366;
    const w = 0.0011;
    const c = Math.cos(a);
    const s = Math.sin(a);
    const px = -s * w;
    const py = c * w;
    ticks.push(
      c * r0 + px, s * r0 + py, 0, c * r1 + px, s * r1 + py, 0, c * r1 - px, s * r1 - py, 0,
      c * r0 + px, s * r0 + py, 0, c * r1 - px, s * r1 - py, 0, c * r0 - px, s * r0 - py, 0,
    );
  }
  const tg = new BufferGeometry();
  tg.setAttribute("position", new BufferAttribute(new Float32Array(ticks), 3));
  const tickMesh = add(tg, 0.75);
  flat.add(tickMesh);

  // two tilted orbits, each with a travelling bead
  const orbits: { pivot: Group; bead: Mesh; speed: number }[] = [];
  const beadGeo = new SphereGeometry(0.006, 12, 8);
  geometries.push(beadGeo);
  for (const [tilt, yaw, r, speed] of [
    [1.15, 0.4, 0.43, 0.35],
    [-1.05, -0.7, 0.4, -0.27],
  ] as const) {
    const pivot = new Group();
    pivot.rotation.set(tilt, yaw, 0);
    pivot.add(add(new RingGeometry(r - 0.0009, r + 0.0009, 256, 1), 0.45));
    const beadMat = new MeshBasicMaterial({ color: new Color(6, 4, 1.8), transparent: true, blending: AdditiveBlending, depthWrite: false });
    materials.push(beadMat);
    const bead = new Mesh(beadGeo, beadMat);
    bead.position.set(r, 0, 0);
    const spin = new Group();
    spin.add(bead);
    pivot.add(spin);
    group.add(pivot);
    orbits.push({ pivot: spin, bead, speed });
  }

  return {
    group,
    /** spin: an angle that runs faster while the bud charges; scale: the rings close in, then fly out */
    update(spin: number, amount: number, scale: number) {
      group.visible = amount > 0.005;
      if (!group.visible) return;
      group.scale.setScalar(scale);
      flat.rotation.z = spin * 0.05;
      tickMesh.rotation.z = -spin * 0.09;
      orbits.forEach((o) => (o.pivot.rotation.z = spin * o.speed));
      materials.forEach((m) => {
        m.userData.base ??= m.opacity;
        m.opacity = (m.userData.base as number) * amount;
      });
    },
    dispose() {
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
    },
  };
}
